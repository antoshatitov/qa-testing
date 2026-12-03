import foundation from './content/foundations.json';
import backend from './content/backend.json';
import python from './content/python.json';
import delivery from './content/delivery.json';
import exams from './content/exam.json';

export type Section = {title:string; body:string; code?:string};
export type Question = {q:string; options:string[]; correct:number; why:string};
export type Exercise = {id:string; title:string; task:string; example:string; rubric:string[]; quiz:Question[]};
export type Lesson = Exercise & {goal:string; sections:Section[]};
export type Exam = Exercise & {brief:string; exhibits:Section[]};
export const units = [
  {id:'f', title:'Ручное тестирование', subject:'Тест-дизайн', description:'От первого требования до воспроизводимого дефекта.', outcome:'Чек-лист, карта рисков и баг-репорт', lessons:foundation as Lesson[]},
  {id:'b', title:'Backend, API и SQL', subject:'Backend', description:'Запросы, контракты и состояние данных за интерфейсом.', outcome:'Проверки API и SQL-запросы', lessons:backend as Lesson[]},
  {id:'p', title:'Python для QA', subject:'Автоматизация', description:'От пустого репозитория до API-тестов с очисткой данных.', outcome:'Репозиторий с тестами на pytest', lessons:python as Lesson[]},
  {id:'d', title:'UI, инфраструктура и релиз', subject:'Инженерная практика', description:'Тесты в браузере, диагностика падений и решение о выпуске.', outcome:'UI-тест, CI и отчёт о качестве', lessons:delivery as Lesson[]},
];
export const lessons = units.flatMap(u=>u.lessons);
export const finals = exams as Exam[];
export const exercises:Exercise[] = [...lessons,...finals];
export const required = lessons.filter(l=>l.id!=='d5');
export type Written = {answer:string; checks:boolean[]};
export type Submission = {choices:number[]; date:string};
export type StudyData = Record<string,unknown>;
export const writtenKey=(id:string)=>'work3:'+id;
export const score=(item:Exercise, choices:number[])=>item.quiz.reduce((n,q,i)=>n+Number(q.correct===choices[i]),0);
export const threshold=(item:Exercise)=>item.id.startsWith('e')?7:2;
export function attempts(data:StudyData,id:string):Submission[]{
  return Object.entries(data).filter(([k])=>k.startsWith('test3:'+id+':')).map(([,v])=>v as Submission).sort((a,b)=>b.date.localeCompare(a.date));
}
export function mastered(data:StudyData,item:Exercise){
  const w=data[writtenKey(item.id)] as Written|undefined;
  return !!w?.answer.trim() && w.checks.length===item.rubric.length && w.checks.every(Boolean) && attempts(data,item.id).some(a=>score(item,a.choices)>=threshold(item));
}
export const portfolios=[
 {id:'manual',title:'Проверка каталога', brief:'Составь короткий план проверки фильтра цены и формы заявки. Прогони проверки на стенде, включи учебный дефект и опиши последствия для покупателя.', deliver:['Требования, риск и ожидаемая выдача на границе','Фактические результаты и баг-репорт с шагами','Повторная проверка в обычном режиме и вывод о выпуске']},
 {id:'backend',title:'Проверка сервиса заявок',brief:'Проверь жизненный цикл заявки в локальном API. Сохрани запросы, ответы и SQL, который связывает заявку с домом. Затем перенеси три важных сценария в pytest.', deliver:['Успешное создание, валидация неверных данных, удаление','Сверка ответа с SQLite по ID','README с командой запуска и изолированные тестовые данные']},
 {id:'release',title:'Автоматизация перед релизом',brief:'Собери небольшой репозиторий с API-проверками и одним UI-сценарием. Запусти его в CI, разбери одно воспроизводимое падение и представь решение о выпуске.', deliver:['Запуск из чистого окружения по инструкции','Статус CI, лог падения и результат повторного запуска','Краткий отчёт с покрытием, остаточным риском и рекомендацией']},
];
export function validStudyEntry(key:string,v:unknown){
  if(typeof v!=='object'||!v||Array.isArray(v)) return false;
  const obj=v as Record<string,unknown>;
  const [kind,id,uuid,...tail]=key.split(':');
  if(tail.length) return false;
  const item=exercises.find(x=>x.id===id);
  if(kind==='test3' && item && /^[\da-f-]{36}$/i.test(uuid??'')){
    return Array.isArray(obj.choices)&&obj.choices.length===item.quiz.length&&obj.choices.every((a,i)=>Number.isInteger(a)&&a>=0&&a<item.quiz[i].options.length)&&typeof obj.date==='string'&&Number.isFinite(Date.parse(obj.date));
  }
  const rubric=kind==='work3'?item?.rubric:kind==='folio3'?portfolios.find(p=>p.id===id)?.deliver:undefined;
  return uuid===undefined&&!!rubric&&typeof obj.answer==='string'&&obj.answer.trim().length>0&&obj.answer.length<=12000&&Array.isArray(obj.checks)&&obj.checks.length===rubric.length&&obj.checks.every(x=>typeof x==='boolean');
}
