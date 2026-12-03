import Classroom from './study/classroom';
export default function Home(){return <Classroom preview={process.env.NODE_ENV==='development'}/>;}
