// ===== YOUR MATERIAL LIVES HERE =====
// Each subject has a tree. Each node: t (title), n (short note), f (files), c (children).
// Put real files inside the "files" folder and list them like: {name:"Chapter 1 PDF", url:"files/ch1.pdf"}
const T = [{name:"Test file", url:"files/test-notes.txt"}];
const DATA = [
 {subject:"Literary Criticism", tree:{t:"Theoretical and Practical Literary Criticism", c:[
  {t:"Core Concepts and Schools", c:[
   {t:"Definitions of Literary Criticism", n:"Test note: write the definitions here.", f:T},
   {t:"The Literary Critic", f:T},
   {t:"Literary Theory", f:T},
   {t:"Branches of Literary Criticism", f:T}]},
  {t:"Neo-Classical Period and Criticism", c:[
   {t:"Historical Background", f:T},
   {t:"Features of Neoclassicism", f:T},
   {t:"Main Critics and Works", f:T},
   {t:"18th-Century Genres", f:T}]},
  {t:"Romantic Period and Criticism", c:[
   {t:"Romantic Movement Overview", f:T},
   {t:"Characteristics of Romanticism", f:T},
   {t:"Key Texts and Manifestos", f:T},
   {t:"Main Romantic Critics", f:T}]},
  {t:"Practical Literary Analysis", c:[
   {t:"Neoclassical Texts", f:T},
   {t:"Romantic Texts", f:T}]},
  {t:"Glossary of Literary Terms", c:[
   {t:"Allegory", n:"Story where people and places stand for other ideas"},
   {t:"Blank Verse", n:"Unrhymed verse, especially iambic pentameter"},
   {t:"Couplet", n:"Pair of rhyming lines with same meter"},
   {t:"Elegy", n:"Poem of mourning for someone who is dead"},
   {t:"Epic", n:"Long narrative poem in the grand style"},
   {t:"Heroic Couplet", n:"Pair of rhyming iambic pentameter lines"},
   {t:"Mock-Epic", n:"Parody of classical epic grandeur"},
   {t:"Three Unities", n:"Classical unities of time, place, and action"}]}
 ]}},
 {subject:"Test Subject 2", tree:{t:"Sample Subject", c:[
  {t:"Chapter 1", f:T, c:[{t:"Lesson 1.1", f:T},{t:"Lesson 1.2", n:"Another test note."}]},
  {t:"Chapter 2", f:T}]}}
];
