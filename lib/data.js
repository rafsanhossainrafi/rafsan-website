// Seed content for the site. In Step 5 the admin panel edits a copy of this
// data stored in the browser (localStorage key "rr_cms") in Demo Mode.
// When Supabase is connected, the same shapes map to supabase/schema.sql.
export const services=[
["Web Design & Development","I create modern, responsive, and user-friendly website experiences designed to help individuals and businesses establish a professional online presence.",["Personal Portfolio Websites","Business Websites","WordPress Websites","Website Maintenance","Responsive Web Design","Basic Frontend Development"]],
["Digital Marketing","I explore and apply digital marketing strategies to improve online visibility, reach relevant audiences, and support business growth.",["Digital Marketing Strategy","Social Media Marketing","Online Brand Promotion","Content Marketing","Digital Campaign Support"]],
["Meta Marketing","I work with Meta platforms to support social media marketing activities, content management, and advertising campaign setup.",["Facebook Marketing","Instagram Marketing","Meta Ads Campaign Setup","Audience Research","Ad Set Configuration","Social Media Page Management"]],
["Social Media Management","I help maintain and organize social media presence through content planning, publishing, page management, and audience-focused activities.",["Facebook Page Management","Instagram Management","Content Planning","Post Publishing","Social Media Optimization","Brand Consistency"]],
["Video Editing","I create and edit engaging video content with attention to storytelling, pacing, visual consistency, and professional presentation.",["Social Media Video Editing","Educational Videos","Promotional Videos","Documentary-Style Editing","Motion Graphics","Short-Form Content"]],
["Graphic Design","I create visual content with a focus on layout, typography, color consistency, and clear communication.",["Social Media Graphics","Promotional Designs","Thumbnails","Marketing Creatives","Basic Brand Visuals"]],
["Generative AI","I explore generative AI tools and workflows to improve creativity, productivity, content development, and digital production.",["AI-Assisted Content Creation","Prompt Engineering","AI Image Generation","AI Video Workflows","AI Productivity Solutions"]],
["SEO & Online Presence","I have an interest in improving website visibility, online identity, and search-friendly digital content.",["Basic On-Page SEO","Website SEO Setup","Search Engine Optimization Fundamentals","Online Brand Presence","Google Search Visibility Support"]]];

export const courseCategories=["Video Editing","Graphic Design","Digital Marketing","Meta Marketing","Generative AI","WordPress Development","Web Design"];
export const courseStatuses=["Upcoming","Available","Published","Draft","Unpublished"];

// Existing 4 courses: Upcoming + Demo. Level/language/duration/lessons/access
// are not decided yet, so they stay empty and display "To be announced".
// No price is invented: "Price Coming Soon" until Rafsan sets one in admin.
export const courses=[
{slug:"meta-ads-demo",title:"Meta Ads Course (Demo)",cat:"Meta Marketing",status:"Upcoming",demo:true,instructor:"Rafsan Hossain Rafi",accessType:"Premium",level:"",language:"",duration:"",lessonsLabel:"To be announced",lessons:0,price:"Price Coming Soon",priceAmount:0,discountPercent:0,launched:true,image:"",published:"",updated:"",keywords:"",desc:"Demo course — the real curriculum and price will be added from the admin panel.",overview:"",learn:[],requirements:[],accessInfo:"",materials:[],modules:[["Module 1: Getting Started (Demo)",["Introduction and goals (Demo)","Page and ad account setup (Demo)"]],["Module 2: Campaign setup (Demo)",["Choosing your audience (Demo)","Creating ads and setting budget (Demo)"]],["Module 3: Reporting and Optimisation (Demo)",["Reading results (Demo)","Optimising campaigns (Demo)"]]]},
{slug:"video-editing-demo",title:"Video Editing Course (Demo)",cat:"Video Editing",status:"Upcoming",demo:true,instructor:"Rafsan Hossain Rafi",accessType:"Premium",level:"",language:"",duration:"",lessonsLabel:"To be announced",lessons:0,price:"Price Coming Soon",priceAmount:0,discountPercent:0,launched:true,image:"",published:"",updated:"",keywords:"",desc:"Demo course — real lessons and price will be added later.",overview:"",learn:[],requirements:[],accessInfo:"",materials:[],modules:[["Module 1: Editing basics (Demo)",["Timeline and cuts (Demo)","Audio and colour (Demo)"]],["Module 2: Motion graphics (Demo)",["Titles and animation (Demo)","Export and publish (Demo)"]]]},
{slug:"ai-demo",title:"AI Course (Demo)",cat:"Generative AI",status:"Upcoming",demo:true,instructor:"Rafsan Hossain Rafi",accessType:"Premium",level:"",language:"",duration:"",lessonsLabel:"To be announced",lessons:0,price:"Price Coming Soon",priceAmount:0,discountPercent:0,launched:true,image:"",published:"",updated:"",keywords:"",desc:"Demo course — Generative AI and AI-assisted content. Real details will be added when Rafsan provides them.",overview:"",learn:[],requirements:[],accessInfo:"",materials:[],modules:[["Module 1: Introduction to AI (Demo)",["AI tools overview (Demo)","Writing prompts (Demo)"]],["Module 2: Creating Content with AI (Demo)",["Text and images (Demo)","Putting it into practice (Demo)"]]]},
{slug:"video-editing-cloud-ai-demo",title:"Video Editing with Cloud AI Course (Demo)",cat:"Video Editing",status:"Upcoming",demo:true,instructor:"Rafsan Hossain Rafi",accessType:"Premium",level:"",language:"",duration:"",lessonsLabel:"To be announced",lessons:0,price:"Price Coming Soon",priceAmount:0,discountPercent:0,launched:true,image:"",published:"",updated:"",keywords:"",desc:"Demo course — name spelling to be confirmed with Rafsan. Real lessons and price will be added later.",overview:"",learn:[],requirements:[],accessInfo:"",materials:[],modules:[["Module 1: Introduction to Cloud AI Editing (Demo)",["Setup (Demo)","Your first edit (Demo)"]],["Module 2: Editing Faster with AI (Demo)",["Auto cuts and captions (Demo)","Export and publish (Demo)"]]]}];

export const siteSettings={
 youtubeChannelUrl:"https://www.youtube.com/@iamrafsanrafi",
 youtubeHandle:"@iamrafsanrafi",
 youtubeChannelId:"UCQgk03JZtmCjf5tfpM1nwvw",
 email:"rafirafsanhossain@gmail.com",
 linkedin:"https://www.linkedin.com/in/iamrafsanrafi/",
 facebook:"https://www.facebook.com/imrafsanrafi",
 instagram:"https://www.instagram.com/iamrafsanrafi",
 tiktok:"https://www.tiktok.com/@iamrafsanrafi",
 digitopol:"https://digitopol.com",
 whatsapp:"",
 bkash:"",
 nagad:""
};

export const hero={
 badge:"Open to Opportunities & Collaborations",
 name:"RAFSAN HOSSAIN RAFI",
 positioning:"Digital Professional | Web Designer | Digital Marketer | Video Editor",
 tagline:"Building Digital Experiences. Creating Meaningful Impact.",
 title:"Turning Creative Ideas Into Digital Experiences.",
 subtitle:"I'm Rafsan Hossain Rafi, a digital professional working across web design, digital marketing, social media, video editing, and creative technologies.",
 subtitle2:"Passionate about technology, creativity, and building digital solutions that make a difference.",
 primaryLabel:"Explore My Work",primaryHref:"/work",
 secondaryLabel:"Let's Connect",secondaryHref:"/contact",
 photoDark:"/rafsan-dark.webp",photoLight:"/rafsan-light.webp",
 marquee:"Web Design • Digital Marketing • Meta Marketing • Social Media Management • Video Editing • Graphic Design • Generative AI • SEO •"
};

export const sections={
 servicesTitle:"What I Do",
 servicesIntro:"Digital Skills & Creative Solutions",
 coursesTitle:"Learn New Skills. Build Your Future.",
 coursesIntro:"Explore practical courses, tutorials, and learning resources designed to help you develop valuable digital skills.",
 skillsTitle:"My Skills & Expertise",
 skillsIntro:"A growing collection of digital skills, creative abilities, and technologies I work with.",
 blogTitle:"Insights & Learning",
 blogIntro:"Thoughts, tutorials, experiences, and ideas from my digital journey.",
 workTitle:"Selected Works & Projects",
 workIntro:"A collection of creative projects, digital experiences, and practical work.",
 workDesc:"Project samples coming soon — real project samples will be added here. In the meantime, feel free to request samples.",
 aboutTitle:"About Me",
 aboutIntro:"Get to Know the Person Behind the Work.",
 aboutBody:"I'm Rafsan Hossain Rafi, an aspiring digital professional passionate about technology, creativity, and continuous learning.\n\nMy interests and practical skills span several areas of the digital industry, including web design, digital marketing, Meta marketing, social media management, video editing, graphic design, and generative AI.\n\nI enjoy working with digital tools, exploring modern technologies, and developing practical solutions that help individuals and businesses establish and improve their online presence.\n\nThroughout my learning and professional journey, I have focused on improving my technical abilities, creative thinking, and practical understanding of the digital world.\n\nI believe that continuous learning, consistency, and practical experience are essential for long-term growth.\n\nMy long-term ambition is to build meaningful digital ventures, work on innovative projects, and grow as an entrepreneur.",
 contactTitle:"Let's Work Together",
 contactIntro:"Have a project, business idea, collaboration opportunity, or simply want to connect? Feel free to reach out.",
 footerText:"Exploring the intersection of creativity, technology, and digital innovation. Building skills, creating digital experiences, and growing through continuous learning."
};

// Profile content constants (code-editable in this file; hero/sections/services
// above are also editable from the admin panel).
export const profileHighlights=[
["Name","Rafsan Hossain Rafi"],
["Profession","Digital Professional"],
["Primary Interests","Web Design, Digital Marketing & Creative Technology"],
["Education","Higher Secondary Certificate (Humanities)"],
["Location","Bangladesh"],
["Languages","Bangla and English"],
["Career Interest","Digital Industry & Entrepreneurship"]];

export const philosophy={title:"Always Learning. Always Growing.",
 text:"I believe that skills are built through consistent practice, curiosity, and real-world experience. I continuously explore new technologies and seek opportunities to improve my knowledge and abilities."};

export const vision={title:"My Vision",
 text:"To grow as a versatile digital professional and entrepreneur by combining creativity, technology, and strategic thinking to create meaningful digital solutions."};

export const proficiencyOptions=["Beginner","Familiar","Working Knowledge","Intermediate","Advanced"];
// Skills seed: reasonable starting proficiency labels/percentages (set
// 2026-12-23). They are fully editable in Admin -> Skills: change the label
// or %, or clear the % field to hide a progress bar. Label scale used here:
// 85-100 Advanced, 75-84 Intermediate, 65-74 Working Knowledge.
export const skills=[
{id:"skill-1",name:"HTML",category:"Web Design & Development",proficiency:"Advanced",percent:85,desc:"Building the structure of web pages.",icon:"",iconImage:"",visible:true},
{id:"skill-2",name:"CSS",category:"Web Design & Development",proficiency:"Intermediate",percent:82,desc:"Styling layouts, colours and responsive design.",icon:"",iconImage:"",visible:true},
{id:"skill-3",name:"JavaScript",category:"Web Design & Development",proficiency:"Working Knowledge",percent:70,desc:"Adding interactivity to websites.",icon:"",iconImage:"",visible:true},
{id:"skill-4",name:"WordPress",category:"Web Design & Development",proficiency:"Intermediate",percent:80,desc:"Building and customising WordPress websites.",icon:"",iconImage:"",visible:true},
{id:"skill-5",name:"Website Maintenance",category:"Web Design & Development",proficiency:"Intermediate",percent:78,desc:"Updating and looking after live websites.",icon:"",iconImage:"",visible:true},
{id:"skill-6",name:"Digital Marketing",category:"Digital Marketing",proficiency:"Intermediate",percent:82,desc:"Planning and running online marketing activities.",icon:"",iconImage:"",visible:true},
{id:"skill-7",name:"Meta Marketing",category:"Digital Marketing",proficiency:"Advanced",percent:85,desc:"Facebook and Instagram marketing and Meta Ads setup.",icon:"",iconImage:"",visible:true},
{id:"skill-8",name:"Social Media Management",category:"Digital Marketing",proficiency:"Advanced",percent:86,desc:"Managing pages, content planning and publishing.",icon:"",iconImage:"",visible:true},
{id:"skill-9",name:"SEO",category:"Digital Marketing",proficiency:"Working Knowledge",percent:68,desc:"Improving how websites appear in search results.",icon:"",iconImage:"",visible:true},
{id:"skill-10",name:"Content Marketing",category:"Digital Marketing",proficiency:"Intermediate",percent:75,desc:"Creating content that reaches and helps an audience.",icon:"",iconImage:"",visible:true},
{id:"skill-11",name:"Adobe Premiere Pro",category:"Video Editing",proficiency:"Advanced",percent:88,desc:"Editing videos on a professional timeline.",icon:"",iconImage:"",visible:true},
{id:"skill-12",name:"Adobe After Effects",category:"Video Editing",proficiency:"Intermediate",percent:75,desc:"Motion graphics and animated visual effects.",icon:"",iconImage:"",visible:true},
{id:"skill-13",name:"CapCut",category:"Video Editing",proficiency:"Advanced",percent:90,desc:"Fast short-form video editing.",icon:"",iconImage:"",visible:true},
{id:"skill-14",name:"Video Storytelling",category:"Video Editing",proficiency:"Intermediate",percent:82,desc:"Shaping footage into a clear, engaging story.",icon:"",iconImage:"",visible:true},
{id:"skill-15",name:"Motion Graphics",category:"Video Editing",proficiency:"Working Knowledge",percent:72,desc:"Animated titles, graphics and visual elements.",icon:"",iconImage:"",visible:true},
{id:"skill-16",name:"Adobe Photoshop",category:"Graphic Design",proficiency:"Intermediate",percent:84,desc:"Designing and editing images and graphics.",icon:"",iconImage:"",visible:true},
{id:"skill-17",name:"Adobe Illustrator",category:"Graphic Design",proficiency:"Working Knowledge",percent:72,desc:"Vector graphics and design artwork.",icon:"",iconImage:"",visible:true},
{id:"skill-18",name:"Social Media Design",category:"Graphic Design",proficiency:"Advanced",percent:86,desc:"Graphics made for social media posts and campaigns.",icon:"",iconImage:"",visible:true},
{id:"skill-19",name:"Typography & Layout",category:"Graphic Design",proficiency:"Intermediate",percent:78,desc:"Arranging text and elements for clear design.",icon:"",iconImage:"",visible:true},
{id:"skill-20",name:"AI Prompt Engineering",category:"Generative AI",proficiency:"Advanced",percent:88,desc:"Writing effective prompts for AI tools.",icon:"",iconImage:"",visible:true},
{id:"skill-21",name:"AI Image Generation",category:"Generative AI",proficiency:"Advanced",percent:85,desc:"Creating images with generative AI tools.",icon:"",iconImage:"",visible:true},
{id:"skill-22",name:"AI Video Workflows",category:"Generative AI",proficiency:"Intermediate",percent:80,desc:"Using AI tools inside a video production workflow.",icon:"",iconImage:"",visible:true},
{id:"skill-23",name:"AI-Assisted Content Creation",category:"Generative AI",proficiency:"Advanced",percent:87,desc:"Creating content with help from AI tools.",icon:"",iconImage:"",visible:true},
{id:"skill-24",name:"AI Productivity Tools",category:"Generative AI",proficiency:"Intermediate",percent:84,desc:"Using AI tools to work faster and stay organised.",icon:"",iconImage:"",visible:true},
{id:"skill-25",name:"Microsoft Word",category:"Productivity",proficiency:"Advanced",percent:85,desc:"Writing and formatting documents.",icon:"",iconImage:"",visible:true},
{id:"skill-26",name:"Digital Tools",category:"Productivity",proficiency:"Advanced",percent:86,desc:"Everyday online tools for work and learning.",icon:"",iconImage:"",visible:true},
{id:"skill-27",name:"Online Research",category:"Productivity",proficiency:"Intermediate",percent:82,desc:"Finding and checking information online.",icon:"",iconImage:"",visible:true},
];
export const skillCategories=[["Web Design & Development", ["HTML", "CSS", "JavaScript", "WordPress", "Website Maintenance"]], ["Digital Marketing", ["Digital Marketing", "Meta Marketing", "Social Media Management", "SEO", "Content Marketing"]], ["Video Editing", ["Adobe Premiere Pro", "Adobe After Effects", "CapCut", "Video Storytelling", "Motion Graphics"]], ["Graphic Design", ["Adobe Photoshop", "Adobe Illustrator", "Social Media Design", "Typography & Layout"]], ["Generative AI", ["AI Prompt Engineering", "AI Image Generation", "AI Video Workflows", "AI-Assisted Content Creation", "AI Productivity Tools"]], ["Productivity", ["Microsoft Word", "Digital Tools", "Online Research"]]];

export const experience={company:"SoftyPy Pvt. Ltd.",role:"Meta Marketing Executive",
 duration:"2 Months",location:"Dhaka, Bangladesh",
 desc:"Worked with the company's social media operations and supported digital marketing activities, including Facebook page management, content publishing, and Meta advertising campaign setup.",
 responsibilities:["Managed company Facebook pages and social media activities.",
 "Created and published social media posts.",
 "Supported content planning and page activities.",
 "Assisted with Meta Ads campaign setup.",
 "Assisted with ad set configuration.",
 "Supported digital marketing operations."]};

export const education={qualification:"Higher Secondary Certificate (HSC)",field:"Humanities",
 institution:"Government Tungipara College",
 trainingAreas:["Graphic Design","Video Editing","Practical English","Meta Marketing","Generative AI","Microsoft Word"]};

export const whyWorkWithMe=[
["Continuous Learning","I stay curious and continuously explore new technologies, tools, and digital trends."],
["Creative Thinking","I enjoy finding creative approaches to visual communication and digital problem-solving."],
["Adaptability","I am interested in working across different digital disciplines and adapting to new challenges."],
["Growth Mindset","I value feedback, practical experience, and consistent improvement."]];

export const journey=["Early Interest in Technology","Learning Web Design & Development",
"Exploring Digital Marketing","Developing Video Editing & Graphic Design Skills",
"Gaining Practical Meta Marketing Experience","Exploring Generative AI",
"Building Personal Brand & Digital Projects"];

export const workCategories=["Web Design","Digital Marketing","Social Media","Video Editing","Graphic Design","AI Creative Projects"];


export const posts=[
{slug:"welcome-demo",title:"Welcome to My Tutorials (Demo Post)",cat:"Technology",date:"Demo",read:"3 min read",status:"published",image:"",published:"",updated:"",keywords:"",desc:"Demo post — real tutorial articles will be published here from the admin panel.",body:["This is a demo blog post so you can judge the reading layout: heading, paragraphs and spacing.","When the admin panel is ready in the next step, Rafsan will publish real tutorials here — Meta Ads, video editing, AI tools and web design — and they will appear on this page automatically.","New YouTube tutorial videos also appear in the YouTube Tutorials section below, loaded automatically from the channel feed."]},
{slug:"meta-ads-basics-demo",title:"Meta Ads Basics for Beginners (Demo Post)",cat:"Meta Marketing",date:"Demo",read:"5 min read",status:"published",image:"",published:"",updated:"",keywords:"",desc:"Demo article layout for marketing tutorials. Real content coming from the admin panel.",body:["Demo content. A real tutorial here would walk through setting up a Facebook Page, an ad account and a first campaign step by step.","Replace this demo text from the admin panel when the real article is ready."]},
{slug:"video-editing-workflow-demo",title:"A Simple Video Editing Workflow (Demo Post)",cat:"Video Editing",date:"Demo",read:"4 min read",status:"published",image:"",published:"",updated:"",keywords:"",desc:"Demo article layout for editing tutorials. Real content coming from the admin panel.",body:["Demo content. A real tutorial here would cover organising footage, cutting on the timeline, audio, colour and export settings.","Replace this demo text from the admin panel when the real article is ready."]},
{slug:"ai-tools-demo",title:"Getting Started with AI Tools (Demo Post)",cat:"Generative AI",date:"Demo",read:"4 min read",status:"published",image:"",published:"",updated:"",keywords:"",desc:"Demo article layout for AI tutorials. Real content coming from the admin panel.",body:["Demo content. A real tutorial here would introduce practical AI tools for content creation and how to write better prompts.","Replace this demo text from the admin panel when the real article is ready."]}];

export const demoVideos=[
{title:"Demo Video Card — Latest tutorials will load here automatically",note:"Demo layout only"},
{title:"Demo Video Card — New uploads appear without editing the website",note:"Demo layout only"},
{title:"Demo Video Card — Click Visit Channel to watch on YouTube",note:"Demo layout only"}];

// Full CMS seed used by the Step 5 admin panel (Demo Mode: localStorage rr_cms).
export function seedCms(){
 return JSON.parse(JSON.stringify({
  version:4,hero,sections,services,courses,posts,skills,courseReviews:[],media:[],settings:siteSettings,
  categories:["Web Design","Digital Marketing","Meta Marketing","Social Media","Video Editing","Graphic Design","Generative AI","WordPress Development","Technology","Personal Growth"]
 }));
}
