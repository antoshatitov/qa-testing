'use client';
import {useEffect,useState} from 'react';
import {BookOpen,Layers3,FlaskConical,GraduationCap,FolderOpen,Braces,Database,GitBranch,ScanLine,ArrowUpRight,Check,CheckCircle2,Search,Terminal,ChevronRight,Cloud,NotebookPen,Menu,X,Download} from 'lucide-react';
import {lessons,units,required,finals,attempts,mastered,score,threshold,portfolios,writtenKey,type Exercise,type Section,type StudyData,type Written} from './model';
import {useStudy,type Store} from './use-study';
import {Writing,Assessment} from './activities';
import {Lab} from './lab';
import './study.css';

const icons=[ScanLine,Database,Braces,GitBranch];
const nav=[{id:'home',name:'Кабинет',icon:Layers3},{id:'program',name:'Программа',icon:BookOpen},{id:'lab',name:'Лаборатория',icon:FlaskConical},{id:'exam',name:'Экзамен',icon:GraduationCap},{id:'portfolio',name:'Портфолио',icon:FolderOpen}];
const sourceLinks=[
 [['ISTQB Foundation Level','https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/']],
 [['HTTP · MDN','https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods'],['SQL · PostgreSQL','https://www.postgresql.org/docs/current/tutorial-join.html']],
 [['Python Tutorial','https://docs.python.org/3/tutorial/'],['Фикстуры pytest','https://docs.pytest.org/en/stable/how-to/fixtures.html']],
 [['Проверки Playwright','https://playwright.dev/python/docs/test-assertions'],['GitHub Actions','https://docs.github.com/en/actions']],
];
function useRoute(){
 const [route,set]=useState('home');
 useEffect(()=>{const read=()=>{const h=window.location.hash.slice(1)||'home';if(/^(overview|roadmap|practice|exams|notes|backup)(\/|$)/.test(h)){window.location.replace('/archive#'+h);return;}set(h);};read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read);},[]);
 useEffect(()=>{window.scrollTo(0,0);},[route]);return route.split('/');
}
function Gauge({value,total}:{value:number;total:number}){return <div className="gauge" role="progressbar" aria-label="Пройдено" aria-valuenow={value} aria-valuemin={0} aria-valuemax={total}><i style={{width:100*value/total+'%'}}/></div>;}
function UnitCards({data}:{data:StudyData}){return <div className="unit-grid">{units.map((u,i)=>{const Icon=icons[i];const count=u.lessons.filter(l=>mastered(data,l)).length;return <a className={'unit unit-'+i} key={u.id} href={'#program/'+u.id}><div className="unit-top"><span className="unit-icon"><Icon size={24}/></span><small>{u.lessons.length} уроков</small></div><h3>{u.title}</h3><p>{u.description}</p><div className="unit-bottom"><span>Пройдено {count} / {u.lessons.length}</span><ChevronRight size={17}/></div><Gauge value={count} total={u.lessons.length}/></a>;})}</div>;}
function Dashboard({store}:{store:Store}){
 const {data}=store, next=required.find(l=>!mastered(data,l));
 const completed=required.filter(l=>mastered(data,l)).length;
 const unit=units.find(u=>u.lessons.some(l=>l.id===next?.id));
 const weak=lessons.filter(l=>{const a=attempts(data,l.id)[0];return a&&score(l,a.choices)<threshold(l)});
 return <><header className="view-title"><span className="kicker">Личный кабинет</span><h1>Моё обучение</h1></header>
 <section className="course-cover"><div className="cover-content"><span className="cover-sub"><span/>Профессиональный курс</span><h2>Инженер по<br/>тестированию<span className="punct">.</span></h2><p>Ручное тестирование, Backend и автоматизация на Python</p><a className="cta cover-btn" href={next?'#lesson/'+next.id:'#exam'}><BookOpen size={17}/>{!next?'Перейти к экзамену':completed||Object.keys(data).some(k=>/^(work3|test3):/.test(k))?'Продолжить курс':'Начать первый урок'}</a></div>
 <div className="cover-art" aria-label="Пример проверки API для заявки"><div className="trace-card"><div className="trace-head"><Terminal size={15}/><span>catalog / test_lead.py</span></div><div className="trace-body"><span className="code-dim"># Создание заявки</span><br/><b>POST</b> /api/leads<br/><span className="code-dim">↳</span> <em>201 Created</em><hr/>status = lead[<em>"status"</em>]<br/><b>assert</b> status == <em>"new"</em></div><div className="trace-pass"><Check size={14}/> Проверка пройдена</div></div></div></section>
 <div className="progress-strip"><div><span className="kicker">Твой прогресс</span><b>{completed} <small>из {required.length} обязательных уроков</small></b></div><div><Gauge value={completed} total={required.length}/><small>{next?'Текущий раздел · '+unit?.title:'Обязательные уроки пройдены'}</small></div></div>
 <div className="section-title"><h2>Разделы курса</h2><a href="#program">Вся программа <ChevronRight size={16}/></a></div><UnitCards data={data}/>
 {weak.length>0&&<section className="worksheet"><h2>Повторить после проверки</h2>{weak.map(l=><a className="simple-link" href={'#lesson/'+l.id} key={l.id}>{l.title}<ChevronRight size={16}/></a>)}</section>}
 <div className="section-title"><h2>Практикум</h2></div><div className="resource-grid"><a href="#lab"><FlaskConical/><div><h3>Лаборатория каталога</h3><p>Сравни две сборки, найди дефект и проверь API.</p></div><ChevronRight/></a><a href="#portfolio"><FolderOpen/><div><h3>Работы в портфолио</h3><p>Три проекта с критериями готовности.</p></div><ChevronRight/></a></div></>;
}
function Program({detail,store}:{detail:string;store:Store}){
 const [query,setQuery]=useState('');
 const current=units.find(u=>u.id===detail);
 const list=(current?[current]:units).map(u=>({...u,visible:u.lessons.filter(l=>(l.title+' '+l.goal+' '+u.title).toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')))})).filter(u=>u.visible.length);
 return <><header className="view-title"><span className="kicker">Маршрут обучения</span><h1>{current?.title||'Программа курса'}</h1><p>{current?.description||'Проходи уроки последовательно. Для зачёта сохрани решение практики, сверь его по критериям и пройди проверку знаний.'}</p></header>
 {!current&&<details className="study-guide"><summary>Как заниматься самостоятельно</summary><p>Для начала выдели три занятия в неделю. Первое посвяти чтению и воспроизведению примера, второе — самостоятельной задаче, третье — проверке ошибок и работе на стенде. Сложные уроки по коду можно растянуть на несколько занятий.</p><ol><li>В первом разделе подготовь баг-репорт и проверь его по шагам в лаборатории.</li><li>После Backend собери коллекцию запросов и приложи результаты сверки с базой.</li><li>В блоке Python перенеси ручные проверки в pytest. В последнем разделе запусти их в CI и подготовь отчёт.</li><li>Сдай один итоговый кейс. Если остались пробелы, вернись к нужному уроку и проверь себя на втором варианте.</li></ol><p>Учебные кейсы содержат собственные контракты и данные. Для запуска на компьютере используй контракт и примеры из архива лаборатории. Теорию и разборы можно проходить с телефона.</p></details>}
 <div className="filters"><a aria-current={!current?'page':undefined} href="#program">Все разделы</a>{units.map(u=><a key={u.id} aria-current={current===u?'page':undefined} href={'#program/'+u.id}>{u.subject}</a>)}</div>
 <label className="searchbox"><Search size={18}/><input aria-label="Найти урок" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти урок по теме"/></label>
 {list.map(u=><section className="lesson-list" key={u.id}><div className="list-heading"><span className="kicker">{u.outcome}</span><h2>{u.title}</h2></div>{u.visible.map(l=><a key={l.id} href={'#lesson/'+l.id}><span className={'lesson-glyph '+(mastered(store.data,l)?'done':'')}>{mastered(store.data,l)?<Check size={18}/>:<BookOpen size={18}/>}</span><div><b>{l.title}</b><p>{l.goal}</p>{l.id==='d5'&&<small>По желанию</small>}</div><ChevronRight size={18}/></a>)}</section>)}
 {!list.length&&<p className="worksheet">Уроков по этому запросу нет. Попробуй «SQL», «Python» или «требования».</p>}</>;
}
function Article({sections}:{sections:Section[]}){return <article className="worksheet article">{sections.map((s,i)=><section key={i}><h2>{s.title}</h2><div className="prose-text">{s.body}</div>{s.code&&<pre tabIndex={0}><code>{s.code}</code></pre>}</section>)}</article>;}
function Reader({item,isExam,tab,store}:{item:Exercise;isExam:boolean;tab:string;store:Store}){
 const unitIndex=units.findIndex(u=>u.lessons.some(l=>l.id===item.id)),unit=units[unitIndex];
 const exam=isExam?finals.find(e=>e.id===item.id):undefined;
 const lesson=lessons.find(l=>l.id===item.id);
 const base='#'+(isExam?'exam':'lesson')+'/'+item.id;
 const sub=['work','test'].includes(tab)?tab:'read';
 const next=lessons[lessons.findIndex(l=>l.id===item.id)+1];
 const practical=store.data[writtenKey(item.id)] as Written|undefined;
 const testDone=attempts(store.data,item.id).some(a=>score(item,a.choices)>=threshold(item));
 return <><a className="back" href={exam?'#exam':'#program/'+unit?.id}>‹ {isExam?'Все варианты':unit?.title}</a><header className="view-title"><span className="kicker">{isExam?'Итоговый кейс':item.id==='d5'?'Дополнительный урок':'Урок '+(lessons.indexOf(lesson!)+1)+' из '+lessons.length}</span><h1>{item.title}</h1><p>{exam?.brief||lesson?.goal}</p></header>
 <div className="reader-grid"><div className="reading"><nav className="reader-tabs" aria-label="Этапы урока">{[['read',isExam?'Материалы дела':'Учебник'],['work','Практика'],['test','Тест']].map(([id,name])=><a aria-current={sub===id?'page':undefined} href={base+'/'+id} key={id}>{name}</a>)}</nav>
 {sub==='read'?<><Article sections={exam?.exhibits||lesson?.sections||[]}/><a className="cta" href={base+'/work'}>Перейти к практике</a></>:sub==='work'?<><Writing key={item.id} store={store} recordKey={writtenKey(item.id)} task={item.task} example={!isExam||attempts(store.data,item.id).length?item.example:undefined} rubric={item.rubric}/>{isExam&&!attempts(store.data,item.id).length&&<p className="exam-note">Эталон письменной работы откроется после первой сдачи теста.</p>}<a className="secondary-btn" href={base+'/test'}>Открыть проверочный тест</a></>:<>{isExam&&!practical?.answer.trim()?<section className="worksheet"><h2>Сначала зафиксируй своё расследование</h2><p>Сохрани письменное решение до просмотра вариантов ответа. Затем вернись сюда и пройди тест.</p><a className="cta" href={base+'/work'}>Записать решение</a></section>:<Assessment key={item.id} item={item} store={store}/>}{mastered(store.data,item)&&<a className="cta" href={isExam?'#portfolio':next?'#lesson/'+next.id:'#exam'}>{isExam?'К портфолио':next?'Следующий урок':'К экзамену'}</a>}</>}
 </div><aside className="reader-side"><span className="kicker">Для зачёта</span><h3>{mastered(store.data,item)?'Зачтено':'Результат работы'}</h3><p><CheckCircle2 className={practical?.checks.every(Boolean)?'checked':''} size={18}/>Практика с самопроверкой</p><p><CheckCircle2 className={testDone?'checked':''} size={18}/>Тест · минимум {threshold(item)} из {item.quiz.length}</p>
 {!isExam&&<><hr/><span className="kicker">Дополнительно</span>{sourceLinks[unitIndex].map(([label,url])=><a key={url} href={url} rel="noreferrer" target="_blank">{label}<ArrowUpRight size={14}/></a>)}<a href="#lab">Учебный стенд<FlaskConical size={15}/></a></>}
 </aside></div></>;
}
function Exams({store}:{store:Store}){return <><header className="view-title"><span className="kicker">Итоговая аттестация</span><h1>Разбор инцидента</h1><p>Выбери один вариант для зачёта. Второй пригодится для независимой повторной попытки. В каждом есть контракт, наблюдения, письменная работа и восемь новых вопросов.</p></header><div className="exam-grid">{finals.map((e,i)=><a key={e.id} className="exam-card" href={'#exam/'+e.id}><span className="kicker">Вариант {i+1} {mastered(store.data,e)?'· Зачтено':''}</span><h2>{e.title}</h2><p>{e.brief}</p><b>Открыть материалы <ChevronRight size={17}/></b></a>)}</div><div className="worksheet"><h2>Как сдавать самостоятельно</h2><p>Сначала прочитай материалы и сохрани своё расследование. Сверь доказательства с критериями, затем ответь на вопросы. Порог теста — 7 из 8. Сохрани итоговую работу в портфолио вместе с описанием того, что осталось непроверенным.</p></div></>;}
function Portfolio({detail,store}:{detail:string;store:Store}){const p=portfolios.find(p=>p.id===detail);
 return <><header className="view-title"><span className="kicker">Подготовка к работе</span><h1>{p?.title||'Моё портфолио'}</h1><p>{p?'Сохрани ссылку на репозиторий или текст работы и оцени результат по критериям.':'Собирай работы по мере обучения. Для собеседования подготовь короткий рассказ о риске, своём решении и полученном результате.'}</p></header>
 {p?<><a className="back" href="#portfolio">‹ Все проекты</a><Writing portfolio store={store} recordKey={'folio3:'+p.id} task={p.brief} rubric={p.deliver}/></>:portfolios.map((project,i)=>{const a=store.data['folio3:'+project.id] as Written|undefined;return <a key={project.id} className="portfolio-row" href={'#portfolio/'+project.id}><FolderOpen/><div><span className="kicker">Проект {i+1} · {a?.checks.every(Boolean)?'Готов':a?'В работе':'К выполнению'}</span><h2>{project.title}</h2><p>{project.brief}</p></div><ChevronRight/></a>})}</>;}
export default function Classroom({preview}:{preview:boolean}){
 const store=useStudy(preview), [route='home',id='',tab='read']=useRoute();
 const [menu,setMenu]=useState(false);useEffect(()=>setMenu(false),[route,id,tab]);
 const active=route==='lesson'?'program':route;
 const lesson=lessons.find(l=>l.id===id), exam=finals.find(e=>e.id===id);
 return <div className="camp"><header className="mast"><div className="mast-inner"><a href="#home" className="wordmark"><span><Terminal size={21}/></span>QA Academy</a><button aria-label="Разделы курса" aria-expanded={menu} className="menu-toggle" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button><nav className={menu?'open':''} aria-label="Основная навигация">{nav.map(({id,name,icon:Icon})=><a key={id} href={'#'+id} aria-current={active===id?'page':undefined} onClick={()=>setMenu(false)}><Icon size={17}/>{name}</a>)}</nav></div></header>
 <main className="camp-main">{(store.status==='auth'||store.status==='error')&&<div className="warning" role="status">{store.status==='auth'?<>Для сохранения прогресса нужен вход. <a href="/signin-with-chatgpt?return_to=%2F" target="_top">Войти через ChatGPT</a></>:<>Не удалось синхронизировать прогресс. <button onClick={()=>void store.reload()}>Повторить</button></>}</div>}
 {route==='program'?<Program detail={id} store={store}/>:route==='lesson'&&lesson?<Reader item={lesson} isExam={false} tab={tab} store={store}/>:route==='exam'&&exam?<Reader item={exam} isExam tab={tab} store={store}/>:route==='exam'?<Exams store={store}/>:route==='portfolio'?<Portfolio key={id} detail={id} store={store}/>:route==='lab'?<Lab/>:<Dashboard store={store}/>}</main>
 <footer className="camp-footer"><div><span><Cloud size={16}/>{store.status==='ready'?(store.busy?'Сохранение…':preview?'Учебный предпросмотр':'Прогресс синхронизирован'):store.status==='loading'?'Загрузка прогресса…':'Синхронизация недоступна'}</span><a href="/archive#notes"><NotebookPen size={15}/> Старые материалы и конспекты</a><a href="/archive#backup"><Download size={15}/> Копия прогресса</a></div></footer></div>;
}
