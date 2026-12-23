import Site from "../../../components/Site";
import {posts} from "../../../lib/data";
export function generateStaticParams(){return posts.map(p=>({slug:p.slug}))}
export async function generateMetadata({params}){const {slug}=await params;const p=posts.find(x=>x.slug===slug);return {title:(p?p.title:"Tutorial")+" — Rafsan Hossain Rafi",description:p?p.desc:""}}
export default async function Page({params}){const {slug}=await params;return <Site view="post" slug={slug}/>}
