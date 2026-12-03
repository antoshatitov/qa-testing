'use client';
import {useState} from 'react';
import {Download,FlaskConical} from 'lucide-react';
const houses=[{id:1,price:7999999},{id:2,price:8000000},{id:3,price:8000001}];
export function Lab(){
 const [build,setBuild]=useState('A'),[limit,setLimit]=useState('8000000');
 const [run,setRun]=useState<{build:string;limit:number;ids:number[]}|null>(null);
 const [prediction,setPrediction]=useState<number[]>([]);
 const [expected,setExpected]=useState<number[]>([]);
 const valid=/^\d{1,12}$/.test(limit);
 return <><header className="view-title"><span className="kicker">Тренажёр</span><h1>Лаборатория QA</h1><p>Проверь границу цены и сравни своё ожидание с ответом учебной сборки.</p></header>
 <section className="worksheet"><div className="sheet-heading"><h2>Фильтр каталога</h2><p>Условие продукта — показать все дома с ценой до указанной суммы включительно. В одной из двух сборок заложен дефект. Найди минимальный пример и опиши расхождение.</p></div>
 <div className="seed-list">{houses.map(h=><div key={h.id}><small>Дом · ID {h.id}</small><b>{h.price.toLocaleString('ru-RU')} ₽</b></div>)}</div>
 <div className="lab-fields"><label>Сборка<select value={build} onChange={e=>setBuild(e.target.value)}><option>A</option><option>B</option></select></label><label>Максимальная цена, ₽<input inputMode="numeric" value={limit} onChange={e=>setLimit(e.target.value)}/></label></div>
 {!valid&&<p className="help">Введи от 1 до 12 цифр без пробелов.</p>}<fieldset className="predict"><legend>Какие ID должны вернуться по требованию?</legend>{houses.map(h=><label key={h.id}><input type="checkbox" checked={prediction.includes(h.id)} onChange={()=>setPrediction(p=>p.includes(h.id)?p.filter(v=>v!==h.id):[...p,h.id].sort())}/> ID {h.id}</label>)}</fieldset>
 <button className="cta" disabled={!valid} onClick={()=>{setExpected([...prediction]);setRun({limit:Number(limit),build,ids:houses.filter(h=>build==='A'?h.price<=Number(limit):h.price<Number(limit)).map(h=>h.id)});}}><FlaskConical size={17}/> Выполнить проверку</button>
 {run&&<div className="lab-result" aria-live="polite"><h3>Протокол проверки · сборка {run.build}</h3><pre>GET /api/houses?max_price={run.limit}{'\n'}200 OK{'\n'}{JSON.stringify({houses:houses.filter(h=>run.ids.includes(h.id))},null,2)}</pre><p>Твой прогноз: {expected.join(', ')||'пусто'}. По требованию: {houses.filter(h=>h.price<=run.limit).map(h=>h.id).join(', ')||'пусто'}. Фактически: {run.ids.join(', ')||'пусто'}.</p><p><b>{run.ids.length===houses.filter(h=>h.price<=run.limit).length?'На этих данных отклонения нет.':'Расхождение воспроизведено.'}</b></p></div>}</section>
 <section className="worksheet"><div className="sheet-heading"><span className="kicker">Практика на компьютере</span><h2>Локальный каталог и база заявок</h2><p>Скачай стенд для Postman, SQL и автотестов. Распакуй архив, открой терминал в папке с app.py и выполни команду. Для запуска сервера достаточно Python 3.8 или новее. Открой http://127.0.0.1:8765 в браузере.</p></div><pre># macOS / Linux{'\n'}python3 app.py{'\n'}# Windows{'\n'}py -3 app.py</pre><p>В README есть контракт API, команды и инструкция по включению учебного дефекта. Заявки и база SQLite хранятся на твоём компьютере.</p><a className="cta" href="/qa-catalog-lab.zip" download><Download size={17}/> Скачать стенд · ZIP</a></section></>;
}
