'use client';

import {useEffect, useRef, useState} from 'react';
import type {ChangeEvent, FormEvent, ReactNode} from 'react';
import {
  Activity, BookOpen, BriefcaseBusiness, Check, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, Cloud, CloudOff, Code2, Database, Download, ExternalLink, FlaskConical,
  GitBranch, GraduationCap, LayoutDashboard, ListChecks, Network, NotebookPen, Route,
  Settings, Sparkles, Terminal, Trophy, Upload,
} from 'lucide-react';
import {coreModules, coreTotal, interview, modules, phases, projects} from './curriculum';
import {backupEntries, result, validUrl} from './progress';
import type {Attempt, Entries, EntryValue, Practice, Project} from './progress';
import {passScore, questionsFor} from './questions';

const navigation = [
  {id: 'overview', name: 'Обзор', icon: LayoutDashboard},
  {id: 'roadmap', name: 'Маршрут', icon: Route},
  {id: 'practice', name: 'Практика', icon: FlaskConical},
  {id: 'exams', name: 'Тесты', icon: GraduationCap},
  {id: 'notes', name: 'Конспекты', icon: NotebookPen},
  {id: 'portfolio', name: 'Портфолио', icon: BriefcaseBusiness},
];
const phaseIcons = [ListChecks, Database, Code2, FlaskConical, Network, BriefcaseBusiness];
const previewKey = 'qa-academy-preview-v2';
const storageLabel = 'Резервная копия';
const getModule = (id: string) => modules.find((item) => item.id === id);
const examTitle = (id: string) => id === 'final' ? 'Итоговый экзамен' : id === 'legacy' ? 'Диагностика из первой версии' : getModule(id)?.title ?? 'Тест';
const formatDate = (date: string) => new Intl.DateTimeFormat('ru', {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(date));
const skillCount = (id: string, entries: Entries) => (getModule(id)?.skills ?? []).filter((_, i) => entries['skill:' + id + ':' + i] === true).length;
const hasProject = (value: EntryValue | undefined) => (value as Project | undefined)?.checks.every(Boolean) ?? false;

function Meter({value, label}: {value: number; label: string}) {
  return <div className="meter" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    <span style={{width: value + '%'}}/>
  </div>;
}

function Heading({title, description, action}: {title: string; description: string; action?: ReactNode}) {
  return <header className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</header>;
}

function Academy({preview}: {preview: boolean}) {
  const [location, setLocation] = useState('overview');
  const [entries, setEntries] = useState<Entries>({});
  const [ready, setReady] = useState(false);
  const [connection, setConnection] = useState<'loading' | 'online' | 'error' | 'auth'>('loading');
  const [saving, setSaving] = useState(0);
  const [message, setMessage] = useState('');
  const [importFile, setImportFile] = useState<Entries | null>(null);
  const [attempt, setAttempt] = useState<{id: string; variant: number; key: string; answers: Record<string, number>} | null>(null);
  const pending = useRef(new Set<string>());
  const revision = useRef(0);
  const [page, detail = ''] = location.split('/');
  const activeNav = navigation.find((item) => item.id === page);

  async function refresh() {
    const version = revision.current;
    if (pending.current.size) return;
    try {
      if (preview) {
        const saved = localStorage.getItem(previewKey);
        setEntries(saved ? JSON.parse(saved) : {});
      } else {
        const response = await fetch('/api/progress', {cache: 'no-store'});
        if (version !== revision.current || pending.current.size) return;
        if (response.status === 401) { setConnection('auth'); return; }
        if (!response.ok) throw new Error();
        const data = await response.json() as {entries: Entries};
        if (version !== revision.current || pending.current.size) return;
        setEntries(data.entries);
      }
      setReady(true);
      setConnection('online');
    } catch {
      if (version === revision.current) setConnection('error');
    }
  }

  useEffect(() => {
    function readHash() {
      const hash = window.location.hash.slice(1);
      const [view] = hash.split('/');
      setLocation(navigation.some(({id}) => id === view) || view === 'backup' ? hash : 'overview');
    }
    readHash();
    window.addEventListener('hashchange', readHash);
    return () => window.removeEventListener('hashchange', readHash);
  }, []);

  useEffect(() => {
    void refresh();
    function foreground() { if (document.visibilityState === 'visible') void refresh(); }
    window.addEventListener('focus', foreground);
    document.addEventListener('visibilitychange', foreground);
    return () => {
      window.removeEventListener('focus', foreground);
      document.removeEventListener('visibilitychange', foreground);
    };
  }, [preview]);

  useEffect(() => { window.scrollTo(0, 0); }, [location]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 4600);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function persist(key: string, value: EntryValue) {
    if (!ready || pending.current.has(key) || pending.current.has('import')) return false;
    pending.current.add(key);
    revision.current++;
    setSaving(pending.current.size);
    try {
      if (preview) {
        const current = JSON.parse(localStorage.getItem(previewKey) ?? '{}');
        localStorage.setItem(previewKey, JSON.stringify({...current, [key]: value}));
      } else {
        const response = await fetch('/api/progress', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({action: 'set', key, value}),
        });
        if (!response.ok) throw new Error();
      }
      setEntries((current) => ({...current, [key]: value}));
      setConnection('online');
      return true;
    } catch {
      setConnection('error');
      setMessage('Сохранение не удалось. Повтори действие.');
      return false;
    } finally {
      pending.current.delete(key);
      revision.current++;
      setSaving(pending.current.size);
    }
  }

  function exportProgress() {
    const blob = new Blob([JSON.stringify({version: 2, entries}, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'qa-progress-' + new Date().toISOString().slice(0, 10) + '.json';
    link.href = url;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function pickBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setImportFile(null);
    if (!file) return;
    try {
      if (file.size > 1500000) throw new Error();
      const imported = backupEntries(JSON.parse(await file.text()));
      if (!imported || !Object.keys(imported).length) throw new Error();
      setImportFile(imported);
    } catch {
      setMessage('Файл не содержит подходящих данных QA Academy.');
    }
  }

  async function importProgress() {
    if (!importFile || !ready || pending.current.size) return;
    pending.current.add('import');
    revision.current++;
    setSaving(1);
    try {
      if (preview) {
        const local = JSON.parse(localStorage.getItem(previewKey) ?? '{}');
        const merged = {...importFile, ...local};
        localStorage.setItem(previewKey, JSON.stringify(merged));
        setEntries(merged);
      } else {
        const response = await fetch('/api/progress', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({action: 'import', entries: importFile}),
        });
        if (!response.ok) throw new Error();
        setEntries((await response.json() as {entries: Entries}).entries);
      }
      setConnection('online');
      setImportFile(null);
      setMessage('Резервная копия импортирована.');
    } catch {
      setMessage('Импорт не удался. Попробуй ещё раз.');
    } finally {
      revision.current++;
      pending.current.delete('import');
      setSaving(0);
    }
  }

  const attempts = Object.entries(entries)
    .filter(([key]) => key.startsWith('attempt:'))
    .map(([key, value]) => ({key, value: value as Attempt}))
    .sort((a, b) => Date.parse(b.value.date) - Date.parse(a.value.date));
  const completed = coreModules.reduce((count, module) => count + skillCount(module.id, entries), 0);
  const percent = Math.round(completed / coreTotal * 100);
  const projectCount = projects.filter(({id}) => hasProject(entries['project:' + id])).length;
  const exerciseCount = modules.filter(({id}) => (entries['practice:' + id] as Practice | undefined)?.done).length;
  const passed = new Set(attempts.filter(({value}) => value.exam !== 'legacy' && result(value).score >= passScore).map(({value}) => value.exam));
  const nextModule = coreModules.find(({id, skills}) => skillCount(id, entries) < skills.length);
  const nextSkill = nextModule?.skills.find((_, index) => entries['skill:' + nextModule.id + ':' + index] !== true);
  const nextPractice = modules.find(({id}) => !(entries['practice:' + id] as Practice | undefined)?.done);
  const nextPhase = phases.find(({modules}) => modules.includes(nextModule?.id ?? '')) ?? phases[5];
  const selectedModule = getModule(detail);
  const go = (target: string) => { window.location.hash = target; };
  const disabled = !ready || saving > 0;
  const syncIcon = connection === 'online' ? <Cloud size={17}/> : <CloudOff size={17}/>;
  const syncText = preview ? (saving ? 'Сохраняю…' : 'Предпросмотр') : saving ? 'Сохраняю…' :
    connection === 'online' ? 'Синхронизировано' : connection === 'loading' ? 'Загружаю прогресс…' :
    connection === 'auth' ? 'Требуется вход' : 'Связь прервана';

  function startExam(id: string) {
    const tries = attempts.filter(({value}) => value.exam === id).length;
    setAttempt({id, variant: tries % 2, key: 'attempt:' + crypto.randomUUID(), answers: {}});
    go('exams/' + id);
  }

  async function submitExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!attempt) return;
    const examQuestions = questionsFor(attempt.id, attempt.variant);
    if (Object.keys(attempt.answers).length !== examQuestions.length) return;
    const saved = await persist(attempt.key, {exam: attempt.id, date: new Date().toISOString(), answers: attempt.answers});
    if (saved) {
      go('exams/' + attempt.key);
      setAttempt(null);
    }
  }

  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#overview"><span className="brand-icon"><Terminal size={25}/></span><span>QA Academy<small>Python / Backend</small></span></a>
      <nav aria-label="Разделы">
        {navigation.map(({id, name, icon: Icon}) => <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}><Icon size={19}/><span>{name}</span></a>)}
      </nav>
      <div className="sidebar-bottom">
        <a href="#backup" aria-current={page === 'backup' ? 'page' : undefined}><Settings size={18}/><span>{storageLabel}</span></a>
        <div className="profile"><span className="avatar">QA</span><span>Участник<small>Личный кабинет</small></span></div>
      </div>
    </aside>

    <div className="workspace">
      <div className="topbar">
        <span className="breadcrumb"><span>Учебный кабинет</span><ChevronRight size={15}/>{activeNav?.name ?? storageLabel}</span>
        <span className={'sync ' + ((connection === 'error' || connection === 'auth') ? 'sync-error' : '')} aria-live="polite">{syncIcon}{syncText}</span>
      </div>
      <main className="main" id="main">
        {(connection === 'error' || connection === 'auth') && <div className="notice" role="status">
          <span>{connection === 'auth' ? 'Войди через ChatGPT, чтобы сохранить прогресс.' : 'Синхронизация недоступна. Проверь подключение и повтори загрузку.'}</span>
          {connection === 'auth' ? <a className="button secondary" target="_top" href="/signin-with-chatgpt?return_to=%2F">Войти</a> : <button className="button secondary" type="button" onClick={() => void refresh()}>Повторить</button>}
        </div>}

        {page === 'overview' && <>
          <Heading title="Твой план обучения" description="От ручного тестирования до автоматизации API на Python."/>
          <section className="hero">
            <div className="hero-content">
              <div className="eyebrow"><span className="status-dot"/>{ready ? 'Месяц ' + nextPhase.month + ' из 6' : 'Учебный маршрут'}</div>
              <h2>{ready ? nextPhase.title : 'QA Automation Engineer'}</h2>
              <p>{ready && nextSkill ? 'Следующая тема — ' + nextSkill : 'Уроки, практика и контрольные тесты для будущего QA-инженера.'}</p>
              <a className="button primary" href={nextModule ? '#roadmap/' + nextModule.id : '#portfolio'}>
                {completed ? 'Продолжить обучение' : 'Начать обучение'}
              </a>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-large"/><div className="orbit orbit-small"/>
              <div className="terminal">
                <div className="terminal-bar"><i/><i/><i/><span>test_checkout.py</span></div>
                <div className="terminal-body"><span className="code-muted">01</span> <b>def</b> test_delivery():<br/><span className="code-muted">02</span> &nbsp; total = <em>3000</em><br/><span className="code-muted">03</span> &nbsp; <b>assert</b> delivery(total) == <em>0</em></div>
                <div className="terminal-result"><Check size={15}/> 1 passed</div>
              </div>
            </div>
          </section>

          <section className="metrics" aria-label="Статистика обучения">
            <div className="metric panel"><div className="metric-label"><span className="icon-box green"><Activity size={19}/></span>Прогресс маршрута</div><div className="metric-number">{ready ? percent + '%' : '—'}</div><Meter value={percent} label="Навыки основного маршрута"/><div className="muted small">{completed} из {coreTotal} навыков</div></div>
            <div className="metric panel"><div className="metric-label"><span className="icon-box blue"><FlaskConical size={19}/></span>Практика</div><div className="metric-number">{ready ? exerciseCount : '—'}<span> / {modules.length}</span></div><div className="muted small">Выполнено заданий</div></div>
            <div className="metric panel"><div className="metric-label"><span className="icon-box violet"><GraduationCap size={19}/></span>Контрольные тесты</div><div className="metric-number">{ready ? passed.size : '—'}<span> / {modules.length + 1}</span></div><div className="muted small">{attempts.length ? 'Последний результат · ' + result(attempts[0].value).score + '%' : 'Порог прохождения · 80%'}</div></div>
            <div className="metric panel"><div className="metric-label"><span className="icon-box amber"><BriefcaseBusiness size={18}/></span>Портфолио</div><div className="metric-number">{ready ? projectCount : '—'}<span> / {projects.length}</span></div><div className="muted small">Проектов готово</div></div>
          </section>

          <div className="overview-grid">
            <section className="panel section-panel">
              <div className="section-top"><h2>Маршрут обучения</h2><a className="text-action" href="#roadmap">Весь маршрут</a></div>
              <div className="overview-rows">{phases.map((phase, index) => {
                const id = phase.modules.find((module) => skillCount(module, entries) < (getModule(module)?.skills.length ?? 0)) ?? phase.modules[0];
                const total = phase.modules.reduce((sum, module) => sum + (getModule(module)?.skills.length ?? 0), 0);
                const count = phase.modules.reduce((sum, module) => sum + skillCount(module, entries), 0);
                const Icon = phaseIcons[index];
                return <a className="phase-row" key={phase.month} href={id ? '#roadmap/' + id : '#roadmap/interview'}>
                  <span className={'icon-box ' + (nextPhase.month === phase.month ? 'green' : 'neutral')}><Icon size={19}/></span>
                  <span className="row-title">{phase.title}<small>Месяц {phase.month}</small></span>
                  <span className={'row-count' + (nextPhase.month === phase.month ? ' current' : '')}>{nextPhase.month === phase.month ? 'Текущий' : total ? count + '/' + total : 'Проекты'}</span>
                  <ChevronRight className="row-chevron" size={16}/>
                </a>;
              })}</div>
            </section>
            <div className="overview-right">
              <section className="panel section-panel next-card">
                <div className="section-top"><h2>Ближайшая практика</h2><span className="icon-box blue"><FlaskConical size={19}/></span></div>
                <h3>{nextPractice?.practice.title ?? 'Все задания выполнены'}</h3>
                <p className="muted">{nextPractice ? 'Разбери задачу, запиши решение и сверь его с критериями.' : 'Решения доступны в разделе практики.'}</p>
                <a className="button secondary" href={nextPractice ? '#practice/' + nextPractice.id : '#practice'}>{nextPractice ? 'Открыть задание' : 'Все задания'}</a>
              </section>
              <section className="panel section-panel history-card">
                <div className="section-top"><h2>Последние попытки</h2><a className="text-action" href="#exams">Все тесты</a></div>
                {attempts.length ? attempts.slice(0, 3).map(({key, value}) => <a className="history-row" key={key} href={'#exams/' + key}><span>{examTitle(value.exam)}<small>{formatDate(value.date)}</small></span><strong>{result(value).score}%</strong></a>) : <div className="empty-inline"><CircleHelp size={20}/><span>Здесь появятся результаты после первого теста.</span></div>}
              </section>
            </div>
          </div>
        </>}

        {page === 'roadmap' && !detail && <>
          <Heading title="Маршрут обучения" description="6 месяцев · 78 основных навыков · цель — Junior QA Automation на Python."/>
          <div className="route-list">{phases.map((phase, index) => {
            const Icon = phaseIcons[index];
            return <section className="panel section-panel route-card" key={phase.month}>
              <div className="route-header"><span className="icon-box green"><Icon size={22}/></span><div><div className="subtle">Месяц {phase.month}</div><h2>{phase.title}</h2></div></div>
              <p className="muted">{phase.summary}</p>
              <div className="tags">{phase.tools.map((tool) => <span key={tool}>{tool}</span>)}</div>
              {phase.modules.map((id) => <a key={id} className="module-link" href={'#roadmap/' + id}><span>{getModule(id)?.title}</span><span>{skillCount(id, entries)}/{getModule(id)?.skills.length}<ChevronRight size={17}/></span></a>)}
              {phase.month === 3 && <a className="module-link" href="#roadmap/infra"><span>Git и GitHub в модуле инфраструктуры</span><ChevronRight size={17}/></a>}
              {phase.month === 6 && <><a className="module-link" href="#roadmap/interview"><span>Подготовка к собеседованию</span><ChevronRight size={17}/></a><a className="module-link" href="#portfolio"><span>Собрать портфолио</span><ChevronRight size={17}/></a></>}
            </section>;
          })}</div>
          <section className="panel section-panel elective"><div className="route-header"><span className="icon-box violet"><Sparkles size={22}/></span><div><div className="subtle">Дополнительный модуль</div><h2>AI Evals</h2></div></div><p className="muted">Оценка ответов LLM, датасеты, RAG и регрессионные проверки.</p><a className="module-link" href="#roadmap/evals"><span>Открыть модуль</span><span>{skillCount('evals', entries)}/4 <ChevronRight size={17}/></span></a></section>
        </>}

        {page === 'roadmap' && selectedModule && <>
          <a className="back-link" href="#roadmap"><ChevronLeft size={17}/> Маршрут</a>
          <Heading title={selectedModule.title} description={selectedModule.id === 'evals' ? 'Дополнительный модуль' : 'Основной маршрут · Python и Backend'}/>
          <div className="detail-grid">
            <section className="panel section-panel">
              <div className="section-top"><h2>Чек-лист навыков</h2><span className="pill">{skillCount(detail, entries)} / {selectedModule.skills.length}</span></div>
              <Meter value={Math.round(skillCount(detail, entries) / selectedModule.skills.length * 100)} label="Прогресс модуля"/>
              <div className="checklist">{selectedModule.skills.map((skill, index) => {
                const key = 'skill:' + detail + ':' + index;
                return <label className="check-row" key={key}><input type="checkbox" checked={entries[key] === true} disabled={!ready || pending.current.has(key)} onChange={(event) => void persist(key, event.target.checked)}/><span>{skill}</span></label>;
              })}</div>
            </section>
            <div className="overview-right">
              <section className="panel section-panel"><div className="section-top"><h2>Краткая теория</h2><span className="icon-box blue"><BookOpen size={19}/></span></div><p className="body-copy">{selectedModule.lesson}</p><a className="resource-link" href={selectedModule.resource[1]} target="_blank" rel="noreferrer">{selectedModule.resource[0]} <ExternalLink size={15}/></a></section>
              <section className="panel section-panel"><div className="section-top"><h2>Закрепить тему</h2></div><div className="action-stack"><a className="button primary" href={'#practice/' + detail}>Практическое задание</a><a className="button secondary" href={'#exams/' + detail}>Контрольный тест</a><a className="button secondary" href={'#notes/' + detail}>Добавить конспект</a></div></section>
            </div>
          </div>
        </>}

        {page === 'roadmap' && detail === 'interview' && <>
          <a className="back-link" href="#roadmap"><ChevronLeft size={17}/> Маршрут</a>
          <Heading title="Подготовка к собеседованию" description="Месяц 6 · прорепетируй ответы и подготовь примеры из своих проектов."/>
          <section className="panel section-panel"><h2>Что отработать</h2><div className="checklist">{interview.map(([title, task], index) => {
            const key = 'interview:' + index;
            return <label key={title} className="check-row"><input type="checkbox" checked={entries[key] === true} disabled={!ready || pending.current.has(key)} onChange={(event) => void persist(key, event.target.checked)}/><span><strong>{title}</strong><small>{task}</small></span></label>;
          })}</div></section>
        </>}

        {page === 'practice' && !selectedModule && <>
          <Heading title="Практика" description="Решай задачи, сохраняй решения и оценивай их по критериям."/>
          <div className="card-grid">{modules.map((module) => <a className="panel section-panel task-card" key={module.id} href={'#practice/' + module.id}>
            <div className="section-top"><span className="icon-box blue"><FlaskConical size={20}/></span>{(entries['practice:' + module.id] as Practice | undefined)?.done ? <span className="pill success"><Check size={14}/> Выполнено</span> : <span className="duration"><Clock3 size={15}/> {module.time}</span>}</div>
            <div className="subtle">{module.title}</div><h2>{module.practice.title}</h2>
          </a>)}</div>
        </>}

        {page === 'practice' && selectedModule && <>
          <a className="back-link" href="#practice"><ChevronLeft size={17}/> Практика</a>
          <Heading title={selectedModule.practice.title} description={selectedModule.title + ' · ' + selectedModule.time}/>
          <div className="detail-grid">
            <section className="panel section-panel"><h2>Условие</h2><p className="body-copy">{selectedModule.practice.task}</p><h3>Критерии самопроверки</h3><ul className="criteria">{selectedModule.practice.criteria.map((item) => <li key={item}>{item}</li>)}</ul><details className="hint"><summary>Подсказка</summary><p>{selectedModule.practice.hint}</p></details></section>
            <Editor key={location} title="Твоё решение" label="Решение задания" placeholder="Запиши проверки, баг-репорт или ссылку на решение…" saved={(entries['practice:' + detail] as Practice | undefined)?.answer ?? ''} done={(entries['practice:' + detail] as Practice | undefined)?.done ?? false} disabled={disabled} onSave={async (answer, done) => {
              const saved = await persist('practice:' + detail, {answer, done: Boolean(done)});
              if (saved) setMessage('Решение сохранено.');
              return saved;
            }}/>
          </div>
        </>}

        {page === 'notes' && <>
          <Heading title="Конспекты" description="Сохраняй примеры, вопросы и выводы по каждому модулю."/>
          <div className="detail-grid notes-layout">
            <section className="panel section-panel"><h2>Модули</h2>{modules.map((module) => <a className={'module-link note-link ' + (module.id === (selectedModule?.id ?? modules[0].id) ? 'selected' : '')} key={module.id} href={'#notes/' + module.id}><span>{module.title}</span>{entries['note:' + module.id] ? <NotebookPen size={17}/> : <ChevronRight size={17}/>}</a>)}</section>
            <Editor key={selectedModule?.id ?? modules[0].id} title={selectedModule?.title ?? modules[0].title} label="Текст конспекта" placeholder="Что понял? Как применить на практике? Что нужно повторить?" saved={(entries['note:' + (selectedModule?.id ?? modules[0].id)] as string | undefined) ?? ''} disabled={disabled} onSave={async (note) => {
              const saved = await persist('note:' + (selectedModule?.id ?? modules[0].id), note);
              if (saved) setMessage('Конспект сохранён.');
              return saved;
            }}/>
          </div>
        </>}

        {page === 'portfolio' && <>
          <Heading title="Портфолио" description="Четыре проекта, которые можно показать на собеседовании." action={<span className="pill success">{projectCount} из {projects.length} готово</span>}/>
          <div className="card-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} saved={entries['project:' + project.id] as Project | undefined} disabled={disabled} onSave={async (value) => {
            const saved = await persist('project:' + project.id, value);
            if (saved) setMessage('Проект сохранён.');
            return saved;
          }}/>)}</div>
        </>}

        {page === 'exams' && !detail && <>
          <Heading title="Контрольные тесты" description="Проверь знания по модулям, затем пройди итоговый экзамен."/>
          <section className="panel exam-banner"><span className="icon-box green"><Trophy size={25}/></span><div><h2>Итоговый экзамен</h2><p>16 вопросов по 8 основным модулям · порог 80%</p></div><a className="button primary" href="#exams/final">Открыть экзамен</a></section>
          <div className="card-grid">{modules.map((module) => {
            const best = Math.max(-1, ...attempts.filter(({value}) => value.exam === module.id).map(({value}) => result(value).score));
            return <a className="panel section-panel task-card" key={module.id} href={'#exams/' + module.id}><div className="section-top"><span className="icon-box violet"><GraduationCap size={20}/></span><span className={best >= passScore ? 'pill success' : 'duration'}>{best >= 0 ? 'Лучший · ' + best + '%' : '4 вопроса'}</span></div><h2>{module.title}</h2></a>;
          })}</div>
          {attempts.length > 0 && <section className="panel section-panel full-history"><h2>История попыток</h2>{attempts.map(({key, value}) => <a className="history-row" href={'#exams/' + key} key={key}><span>{examTitle(value.exam)}<small>{formatDate(value.date)}</small></span><strong>{result(value).score}%</strong></a>)}</section>}
        </>}

        {page === 'exams' && (selectedModule || detail === 'final') && <>
          <a className="back-link" href="#exams"><ChevronLeft size={17}/> Контрольные тесты</a>
          <Heading title={examTitle(detail)} description={(detail === 'final' ? '16' : '4') + ' вопросов · порог прохождения 80%'}/>
          {attempt?.id !== detail ? <section className="panel section-panel"><h2>Готов к проверке?</h2><p className="body-copy">Выбирай один ответ на вопрос. После завершения разбери правильные ответы и повтори нужные темы.</p><button className="button primary" type="button" disabled={disabled} onClick={() => startExam(detail)}>Начать тест</button></section> :
            <form onSubmit={submitExam} className="exam-form">
              {questionsFor(detail, attempt.variant).map((question, index) => <fieldset className="panel section-panel question" key={question.id}>
                <legend className="sr-only">Вопрос {index + 1}</legend><div className="subtle">Вопрос {index + 1} · {examTitle(question.module)}</div><h2>{question.prompt}</h2>
                <div className="options">{question.options.map((option, choice) => <label className="option" key={option}><input type="radio" name={question.id} value={choice} required checked={attempt.answers[question.id] === choice} onChange={() => setAttempt({...attempt, answers: {...attempt.answers, [question.id]: choice}})}/><span>{option}</span></label>)}</div>
              </fieldset>)}
              <div className="exam-footer"><span className="muted" aria-live="polite">Отвечено {Object.keys(attempt.answers).length} из {questionsFor(detail, attempt.variant).length}</span><button className="button primary" disabled={disabled || Object.keys(attempt.answers).length !== questionsFor(detail, attempt.variant).length} type="submit">Проверить ответы</button></div>
            </form>}
        </>}

        {page === 'exams' && detail.startsWith('attempt:') && (() => {
          const saved = entries[detail] as Attempt | undefined;
          if (!saved) return <Heading title="Результат попытки" description={ready ? 'Попытка не найдена.' : 'Загружаю попытку…'}/>;
          const {items, correct, score} = result(saved);
          const revisit = [...new Set(items.filter((item) => saved.answers[item.id] !== item.correct).map((item) => item.module))];
          return <>
            <a className="back-link" href="#exams"><ChevronLeft size={17}/> Контрольные тесты</a>
            <Heading title={examTitle(saved.exam)} description={formatDate(saved.date)}/>
            <section className="panel exam-banner"><span className={'icon-box ' + (score >= passScore ? 'green' : 'amber')}><Trophy size={24}/></span>
              <div><h2>{score}% · {score >= passScore ? 'Тест пройден' : 'Тему стоит повторить'}</h2><p>{items.length ? 'Верных ответов ' + correct + ' из ' + items.length : 'Результат из первой версии QA Academy'}</p></div>
              {saved.exam !== 'legacy' && <button className="button secondary" onClick={() => startExam(saved.exam)} disabled={disabled}>Пройти ещё раз</button>}
            </section>
            {!!revisit.length && <section className="panel section-panel revisit"><h2>Темы для повторения</h2><div className="tags">{revisit.map((id) => <a key={id} href={'#roadmap/' + id}>{examTitle(id)}</a>)}</div></section>}
            <div className="exam-form">{items.map((item) => {
              const correctAnswer = saved.answers[item.id] === item.correct;
              return <section className="panel section-panel review" key={item.id}><span className={'pill ' + (correctAnswer ? 'success' : 'warning')}>{correctAnswer ? 'Верно' : 'Ошибка'}</span><h2>{item.prompt}</h2>
                {!correctAnswer && <p className="muted">Твой ответ — {item.options[saved.answers[item.id]]}</p>}
                <p><strong>Правильный ответ:</strong> {item.options[item.correct]}</p><p className="body-copy">{item.why}</p></section>;
            })}</div>
          </>;
        })()}

        {page === 'backup' && <>
          <Heading title={storageLabel} description="Сохрани копию прогресса или перенеси данные из первой версии QA Academy."/>
          <section className="panel section-panel backup-panel"><h2>Экспорт и импорт</h2><p className="body-copy">Импорт добавляет записи из копии. Если по навыку, конспекту или проекту уже есть данные, сохраняется версия из кабинета.</p>
            <div className="button-group"><button className="button primary" onClick={exportProgress} disabled={disabled}><Download size={17}/> Экспорт JSON</button><label className={'button secondary file-label' + (disabled ? ' disabled' : '')}><Upload size={17}/> Выбрать JSON<input className="sr-only" type="file" accept=".json,application/json" aria-label="Выбрать файл резервной копии JSON" onChange={(event) => void pickBackup(event)} disabled={disabled}/></label></div>
            {importFile && <div className="import-summary"><span>Записей в файле — {Object.keys(importFile).length}</span><button className="button secondary" disabled={disabled} onClick={() => void importProgress()}>Импортировать</button></div>}
          </section>
        </>}
      </main>
    </div>
    {message && <div className="toast" role="status">{message}</div>}
  </div>;
}

function Editor({title, label, placeholder, saved, done, disabled, onSave}: {
  title: string; label: string; placeholder: string; saved: string; done?: boolean; disabled: boolean; onSave: (text: string, done?: boolean) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const content = draft ?? saved;
  const completed = checked ?? done;
  const dirty = content !== saved || completed !== done;
  return <form className="panel section-panel editor" onSubmit={async (event) => {
    event.preventDefault();
    if (await onSave(content, completed)) { setDraft(null); setChecked(null); }
  }}>
    <h2>{title}</h2>
    <textarea aria-label={label} placeholder={placeholder} maxLength={12000} rows={8} value={content} disabled={disabled} onChange={(event) => setDraft(event.target.value)}/>
    {done !== undefined && <label className="check-row"><input type="checkbox" checked={completed ?? false} disabled={disabled} onChange={(event) => setChecked(event.target.checked)}/><span>Задание выполнено</span></label>}
    <div className="editor-actions"><button className="button primary" type="submit" disabled={disabled || !dirty}>Сохранить</button>{dirty && <span className="muted small">Есть изменения</span>}</div>
  </form>;
}

function ProjectCard({project, saved, disabled, onSave}: {project: (typeof projects)[number]; saved?: Project; disabled: boolean; onSave: (value: Project) => Promise<boolean>}) {
  const [draft, setDraft] = useState<Project | null>(null);
  const [invalid, setInvalid] = useState(false);
  const value = draft ?? saved ?? {url: '', checks: project.criteria.map(() => false)};
  const done = value.checks.filter(Boolean).length;
  const submittedDone = saved?.checks.every(Boolean);
  return <form className="panel section-panel project-card" onSubmit={async (event) => {
    event.preventDefault();
    const url = value.url.trim();
    if (url && !validUrl(url)) { setInvalid(true); return; }
    if (await onSave({...value, url})) setDraft(null);
  }}>
    <div className="section-top"><span className="icon-box amber"><GitBranch size={20}/></span><span className={'pill ' + (submittedDone ? 'success' : '')}>{submittedDone ? 'Готово' : done + ' / ' + project.criteria.length}</span></div>
    <h2>{project.title}</h2><p className="muted">{project.tech}</p>
    <div className="project-checks">{project.criteria.map((criterion, index) => <label className="check-row" key={criterion}><input type="checkbox" checked={value.checks[index]} disabled={disabled} onChange={(event) => setDraft({...value, checks: value.checks.map((flag, i) => i === index ? event.target.checked : flag)})}/><span>{criterion}</span></label>)}</div>
    <label className="url-label">Ссылка на проект<input type="url" placeholder="https://github.com/…" value={value.url} maxLength={1000} disabled={disabled} onChange={(event) => { setDraft({...value, url: event.target.value}); setInvalid(false); }}/></label>
    {invalid && <span className="error-text">Укажи ссылку с https:// или http://.</span>}
    <div className="button-group"><button className="button primary" type="submit" disabled={disabled || !draft}>Сохранить</button>{saved?.url && <a className="resource-link" href={saved.url} target="_blank" rel="noreferrer">Открыть проект <ExternalLink size={15}/></a>}</div>
  </form>;
}

export default Academy;
