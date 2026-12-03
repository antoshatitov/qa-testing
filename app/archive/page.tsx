import Academy from '../academy';
export default function Archive(){return <><a className="archive-return" href="/">Вернуться в новый курс</a><Academy preview={process.env.NODE_ENV==='development'}/></>}
