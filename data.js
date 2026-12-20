// ===== YOUR MATERIAL LIVES HERE (no database, no sign-in) =====
// Node: t = title, n = note, f = files, c = children, m = minutes, d = easy|medium|hard,
// o:1 = optional, obj = learning objectives, r = ["titles of prerequisite fragments"]
// Put real files in the "files" folder and list them: {name:"Chapter 1 PDF", url:"files/ch1.pdf"}
const T=[{name:"Test file (txt)",url:"files/test-notes.txt"}];
const DATA=[
{subject:"Literary Criticism",ordered:false,tree:{t:"Theoretical and Practical Literary Criticism",c:[
 {t:"Core Concepts and Schools",c:[
  {t:"Definitions of Literary Criticism",n:"Test note: write the definitions here.",f:T,m:25,d:"easy",obj:"Define literary criticism in your own words."},
  {t:"The Literary Critic",f:T,m:20,d:"easy"},
  {t:"Literary Theory",f:T,m:40,d:"medium",r:["Definitions of Literary Criticism"]},
  {t:"Branches of Literary Criticism",f:T,m:30,d:"medium",r:["Literary Theory"]}]},
 {t:"Neo-Classical Period and Criticism",c:[
  {t:"Historical Background",f:T,m:30,d:"easy"},
  {t:"Features of Neoclassicism",f:T,m:35,d:"medium"},
  {t:"Main Critics and Works",f:T,m:45,d:"hard"},
  {t:"18th-Century Genres",f:T,m:30,d:"medium",o:1}]},
 {t:"Romantic Period and Criticism",c:[
  {t:"Romantic Movement Overview",f:T,m:30,d:"easy"},
  {t:"Characteristics of Romanticism",f:T,m:35,d:"medium"},
  {t:"Key Texts and Manifestos",f:T,m:45,d:"hard"},
  {t:"Main Romantic Critics",f:T,m:40,d:"hard"}]},
 {t:"Practical Literary Analysis",c:[{t:"Neoclassical Texts",f:T,m:50,d:"hard"},{t:"Romantic Texts",f:T,m:50,d:"hard"}]},
 {t:"Glossary of Literary Terms",c:[
  {t:"Allegory",n:"Story where people and places stand for other ideas",m:5},
  {t:"Blank Verse",n:"Unrhymed verse, especially iambic pentameter",m:5},
  {t:"Couplet",n:"Pair of rhyming lines with same meter",m:5},
  {t:"Elegy",n:"Poem of mourning for someone who is dead",m:5},
  {t:"Epic",n:"Long narrative poem in the grand style",m:5},
  {t:"Heroic Couplet",n:"Pair of rhyming iambic pentameter lines",m:5},
  {t:"Mock-Epic",n:"Parody of classical epic grandeur",m:5},
  {t:"Three Unities",n:"Classical unities of time, place, and action",m:5}]}]}},
{subject:"Test Subject 2",ordered:true,tree:{t:"Sample Subject",c:[
 {t:"Chapter 1",f:T,c:[{t:"Lesson 1.1",f:T,m:20},{t:"Lesson 1.2",n:"Another test note.",m:20,r:["Lesson 1.1"]}]},
 {t:"Chapter 2",f:T,m:30,r:["Lesson 1.2"]}]}}
];

// ===== Loads the extra scripts after the page has started (keep this at the bottom) =====
addEventListener("DOMContentLoaded", () => {
  ["features.js", "design.js", "quiz.js", "mobile.js", "offline.js"].forEach(src => {
    if (document.querySelector('script[src*="' + src + '"]')) return;
    const s = document.createElement("script");
    s.src = src === "design.js" ? "design.js?v=2" : src === "quiz.js" ? "quiz.js?v=4" : src === "mobile.js" ? "mobile.js?v=1" : src === "offline.js" ? "offline.js?v=1" : src; // change a number to force a refresh
    s.async = false;
    document.body.append(s);
  });
});
