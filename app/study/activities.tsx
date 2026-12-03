'use client';
import {useState} from 'react';
import {CheckCircle2,RotateCcw} from 'lucide-react';
import {attempts,score,threshold,type Exercise,type Written} from './model';
import type {Store} from './use-study';

function shuffled(size:number){
  const order=Array.from({length:size},(_,i)=>i);
  for(let i=size-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  return order;
}
export function Assessment({item,store}:{item:Exercise;store:Store}){
  const history=attempts(store.data,item.id);
  const [running,setRunning]=useState(false);
  const [choices,setChoices]=useState<number[]>([]);
  const [orders,setOrders]=useState<number[][]>([]);
  const [key,setKey]=useState('');
  const [showHistory,setShowHistory]=useState(false);
  function begin(){
    setChoices(item.quiz.map(()=>-1));setOrders(item.quiz.map(q=>shuffled(q.options.length)));
    setKey('test3:'+item.id+':'+crypto.randomUUID());setRunning(true);
  }
  const last=history[0];
  return <section className="worksheet"><div className="sheet-heading"><span className="kicker">Проверка знаний</span><h2>{item.id[0]==='e'?'Разбор нового случая':'Проверь себя'}</h2><p>Вопросов в проверке — {item.quiz.length}. Минимум для зачёта — {threshold(item)}. Разбор откроется после отправки всей попытки.</p></div>
    {!running && last && <><div className="result-band"><b>{score(item,last.choices)} из {item.quiz.length}</b><span>{score(item,last.choices)>=threshold(item)?'Проверка пройдена':'Стоит повторить материал'}</span></div>
    {item.quiz.map((q,i)=><div className="review-item" key={q.q}><span className={'flag '+(q.correct===last.choices[i]?'ok':'wrong')}>{q.correct===last.choices[i]?'Верно':'Требует разбора'}</span><h3>{q.q}</h3>{q.correct!==last.choices[i]&&<p>Твой ответ — {q.options[last.choices[i]]}</p>}<p><b>Ответ</b> · {q.options[q.correct]}</p><p>{q.why}</p></div>)}</>}
    {!running && <button className="cta" disabled={store.disabled} onClick={begin}>{last?<><RotateCcw size={16}/>Пройти ещё раз</>:'Начать проверку'}</button>}
    {running && <form onSubmit={async e=>{e.preventDefault();if(choices.every(c=>c>=0)&&await store.save(key,{choices,date:new Date().toISOString()})){setRunning(false);document.querySelector('.worksheet')?.scrollIntoView();}}}>
      {item.quiz.map((q,i)=><fieldset key={q.q} className="question"><legend><small>Вопрос {i+1} / {item.quiz.length}</small>{q.q}</legend>{orders[i].map(index=><label key={index} className={choices[i]===index?'picked':''}><input type="radio" name={'q'+i} checked={choices[i]===index} onChange={()=>setChoices(a=>a.map((v,n)=>n===i?index:v))}/>{q.options[index]}</label>)}</fieldset>)}
      <p className="help">Отвечено {choices.filter(x=>x>=0).length} из {item.quiz.length}</p><button className="cta" disabled={store.disabled||choices.includes(-1)}>Проверить ответы</button></form>}
    {!running && history.length>1&&<div><button className="text-button" onClick={()=>setShowHistory(!showHistory)}>История попыток ({history.length})</button>{showHistory&&<ul>{history.map((h,i)=><li key={i}>{new Date(h.date).toLocaleString('ru-RU')} · {score(item,h.choices)} из {item.quiz.length}</li>)}</ul>}</div>}
  </section>;
}
export function Writing({store,recordKey,task,example,rubric,portfolio=false}:{store:Store;recordKey:string;task:string;example?:string;rubric:string[];portfolio?:boolean}){
  const saved=store.data[recordKey] as Written|undefined;
  const [draft,setDraft]=useState<string|null>(null);
  const [message,setMessage]=useState('');
  const [localChecks,setChecks]=useState<boolean[]|null>(null);
  const value=draft??saved?.answer??'';
  const dirty=draft!==null&&draft!==saved?.answer;
  const checks=localChecks??saved?.checks??rubric.map(()=>false);
  const reviewed=!!saved&&!dirty;
  const complete=reviewed&&saved.checks.every(Boolean);
  return <section className="worksheet"><div className="sheet-heading"><span className="kicker">{portfolio?'Работа в портфолио':'Самостоятельная практика'}</span><h2>{portfolio?'Собери результат':'Реши задачу'}</h2><div className="prose-text">{task}</div></div>
    <label className="field-label" htmlFor="solution">{portfolio?'Артефакт и выводы':'Твоё решение'}</label><textarea id="solution" rows={8} maxLength={12000} value={value} onChange={e=>{setDraft(e.target.value);setChecks(null);setMessage('');}} placeholder={portfolio?'Вставь ссылку или саму работу. Укажи, что проверено и какой получен результат.':'Запиши решение, расчёт или код. Объясни, как ты пришёл к выводу.'}/>
    <div className="button-line"><button className="cta" disabled={store.disabled||!value.trim()||(!dirty&&!!saved)} onClick={async()=>{if(await store.save(recordKey,{answer:value.trim(),checks:rubric.map(()=>false)})){setDraft(null);setChecks(null);setMessage('Решение сохранено. Сверь его с критериями ниже.');}}}>{portfolio?'Сохранить работу':'Сохранить решение'}</button>{dirty&&<small>Есть несохранённые изменения</small>}</div>
    {reviewed&&<div className="self-review">{example&&<details><summary>Посмотреть пример решения</summary><div className="prose-text sample">{example}</div></details>}<h3>Самопроверка по критериям</h3><p className="help">Отметь пункты, которые подтверждает твоя работа. При необходимости дополни решение.</p>{rubric.map((c,i)=><label className="rubric-row" key={i}><input type="checkbox" checked={!!checks[i]} onChange={()=>{setChecks(checks.map((v,n)=>n===i?!v:v));setMessage('');}}/>{c}</label>)}<button className="secondary-btn" disabled={store.disabled||!localChecks} onClick={async()=>{if(await store.save(recordKey,{answer:saved.answer,checks})){setChecks(null);setMessage('Самопроверка сохранена.');}}}>Сохранить самопроверку</button>
    {complete&&<p className="complete-tag"><CheckCircle2 size={16}/> Практика зачтена по самооценке</p>}</div>}
    {message&&<p role="status" className="help">{message}</p>}
  </section>;
}
