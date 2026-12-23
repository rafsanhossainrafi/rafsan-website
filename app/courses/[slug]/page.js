import Site from "../../../components/Site";
import {courses} from "../../../lib/data";
export function generateStaticParams(){return courses.map(c=>({slug:c.slug}))}
export async function generateMetadata({params}){const {slug}=await params;const c=courses.find(x=>x.slug===slug);return {title:(c?c.title:"Course")+" — Rafsan Hossain Rafi",description:c?c.desc:""}}
export default async function Page({params}){const {slug}=await params;return <Site view="course" slug={slug}/>}
