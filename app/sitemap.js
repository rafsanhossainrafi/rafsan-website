import {courses,posts} from "../lib/data";
export default function sitemap(){const base=process.env.NEXT_PUBLIC_SITE_URL||"https://your-domain.example";const paths=["","/services","/work","/courses","/tutorials","/blog","/about","/contact","/privacy","/terms",...courses.map(c=>"/courses/"+c.slug),...posts.map(p=>"/blog/"+p.slug)];return paths.map(p=>({url:base+p,lastModified:new Date()}))}
