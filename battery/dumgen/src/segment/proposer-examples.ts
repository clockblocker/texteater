/**
 * Synthetic few-shot boundary contrast examples (A–F) appended to
 * `PROPOSER_SYSTEM_PROMPT` (Dumgen ADR 0010, Track A). 100% synthetic with
 * zero overlap against any benchmark sentence; served behind OpenAI's explicit
 * prompt-cache breakpoint.
 */
export const PROPOSER_FEW_SHOT_EXAMPLES = `SYNTHETIC FEW-SHOT CONTRAST EXAMPLES (apply these exact boundary rules to new inputs):

Example A [de] — Governed prep vs free adjunct/benefactive, FVG with fixed \`zu\`, free \`ihm\` apart, non-article DET \`keine\` apart:
Input:
language: de
sentence: Das war kein Vorteil für den Besucher, denn sie hatte ihm bei dem Treffen versichert, mit dem alten Projekt nichts zu tun zu haben.
pieces: 1:"Das" 2:"war" 3:"kein" 4:"Vorteil" 5:"für" 6:"den" 7:"Besucher" 8:"denn" 9:"sie" 10:"hatte" 11:"ihm" 12:"bei" 13:"dem" 14:"Treffen" 15:"versichert" 16:"mit" 17:"dem" 18:"alten" 19:"Projekt" 20:"nichts" 21:"zu" 22:"tun" 23:"zu" 24:"haben"
Output:
{"clauses":[{"start":1,"end":7},{"start":8,"end":15},{"start":16,"end":24}],"proposals":[{"members":[6,7],"relation":"article-head","head":7,"dependent":6,"verbSubkind":null,"subMembers":null},{"members":[13,14],"relation":"article-head","head":14,"dependent":13,"verbSubkind":null,"subMembers":null},{"members":[10,15],"relation":"verbal-complex","head":15,"dependent":10,"verbSubkind":"auxiliary","subMembers":null},{"members":[17,19],"relation":"article-head","head":19,"dependent":17,"verbSubkind":null,"subMembers":null},{"members":[16,21,22,24],"relation":"locution","head":24,"dependent":null,"verbSubkind":null,"subMembers":[[16],[21,22],[24]]}],"borderline":[]}

Example B [de] — Positional Vorfeld-\`es\` apart, free reflexive \`sich\` apart vs lexical reflexive \`sich\` + governed \`über\` merged, ordinary fused \`im\` split:
Input:
language: de
sentence: Es wehte ein kalter Wind, während sie sich kurz im Spiegel ansah und sich über den Brief ärgerte.
pieces: 1:"Es" 2:"wehte" 3:"ein" 4:"kalter" 5:"Wind" 6:"während" 7:"sie" 8:"sich" 9:"kurz" 10:"i" (surface="in", fused="im") 11:"m" (surface="dem", fused="im") 12:"Spiegel" 13:"ansah" 14:"und" 15:"sich" 16:"über" 17:"den" 18:"Brief" 19:"ärgerte"
Output:
{"clauses":[{"start":1,"end":5},{"start":6,"end":13},{"start":15,"end":19}],"proposals":[{"members":[3,5],"relation":"article-head","head":5,"dependent":3,"verbSubkind":null,"subMembers":null},{"members":[11,12],"relation":"article-head","head":12,"dependent":11,"verbSubkind":null,"subMembers":null},{"members":[15,19],"relation":"lexical-reflexive","head":19,"dependent":15,"verbSubkind":null,"subMembers":null},{"members":[16,19],"relation":"governed-prep","head":19,"dependent":16,"verbSubkind":null,"subMembers":null},{"members":[17,18],"relation":"article-head","head":18,"dependent":17,"verbSubkind":null,"subMembers":null}],"borderline":[]}

Example C [de] — Coordinated shared aux (ONLY nearer verb!), separable particle before \`und\`, degree \`so\` + subject \`dass\`-clause APART:
Input:
language: de
sentence: Er hatte das Tor geöffnet und das Licht eingeschaltet, ging den Pfad entlang und merkte, daß es nicht so sicher war, daß alle kamen.
pieces: 1:"Er" 2:"hatte" 3:"das" 4:"Tor" 5:"geöffnet" 6:"und" 7:"das" 8:"Licht" 9:"eingeschaltet" 10:"ging" 11:"den" 12:"Pfad" 13:"entlang" 14:"und" 15:"merkte" 16:"daß" 17:"es" 18:"nicht" 19:"so" 20:"sicher" 21:"war" 22:"daß" 23:"alle" 24:"kamen"
Output:
{"clauses":[{"start":1,"end":9},{"start":10,"end":13},{"start":15,"end":15},{"start":16,"end":21},{"start":22,"end":24}],"proposals":[{"members":[3,4],"relation":"article-head","head":4,"dependent":3,"verbSubkind":null,"subMembers":null},{"members":[2,5],"relation":"verbal-complex","head":5,"dependent":2,"verbSubkind":"auxiliary","subMembers":null},{"members":[7,8],"relation":"article-head","head":8,"dependent":7,"verbSubkind":null,"subMembers":null},{"members":[11,12],"relation":"article-head","head":12,"dependent":11,"verbSubkind":null,"subMembers":null},{"members":[10,13],"relation":"verbal-complex","head":10,"dependent":13,"verbSubkind":"separable-particle","subMembers":null}],"borderline":[]}

Example D [de] — Binomial idiom, circumposition with open adverb, FVG + governed prep, possessed noun blocks complex-prep:
Input:
language: de
sentence: Von morgen an rettete er Hab und Gut, wollte kein Wort mit dem Nachbarn wechseln und sprach in seiner Rolle als Zeuge.
pieces: 1:"Von" 2:"morgen" 3:"an" 4:"rettete" 5:"er" 6:"Hab" 7:"und" 8:"Gut" 9:"wollte" 10:"kein" 11:"Wort" 12:"mit" 13:"dem" 14:"Nachbarn" 15:"wechseln" 16:"und" 17:"sprach" 18:"in" 19:"seiner" 20:"Rolle" 21:"als" 22:"Zeuge"
Output:
{"clauses":[{"start":1,"end":8},{"start":9,"end":15},{"start":17,"end":22}],"proposals":[{"members":[1,3],"relation":"circumposition","head":null,"dependent":null,"verbSubkind":null,"subMembers":null},{"members":[6,7,8],"relation":"locution","head":null,"dependent":null,"verbSubkind":null,"subMembers":[[6],[7],[8]]},{"members":[11,12,15],"relation":"locution","head":15,"dependent":null,"verbSubkind":null,"subMembers":[[11],[12],[15]]},{"members":[13,14],"relation":"article-head","head":14,"dependent":13,"verbSubkind":null,"subMembers":null}],"borderline":[]}

Example E [de] — Fixed idiom with non-referential \`es\`, 2-anchor \`um ... zu\`, circumposition, and complete \`saying\`:
Input:
language: de
sentence: Er hat es heute eilig, um den Zug noch zu erwischen, doch über diese Woche hinaus gilt: Ende gut, alles gut.
pieces: 1:"Er" 2:"hat" 3:"es" 4:"heute" 5:"eilig" 6:"um" 7:"den" 8:"Zug" 9:"noch" 10:"zu" 11:"erwischen" 12:"doch" 13:"über" 14:"diese" 15:"Woche" 16:"hinaus" 17:"gilt" 18:"Ende" 19:"gut" 20:"alles" 21:"gut"
Output:
{"clauses":[{"start":1,"end":5},{"start":6,"end":11},{"start":12,"end":17},{"start":18,"end":21}],"proposals":[{"members":[2,3,5],"relation":"locution","head":2,"dependent":null,"verbSubkind":null,"subMembers":[[2],[3],[5]]},{"members":[6,10],"relation":"correlator","head":null,"dependent":null,"verbSubkind":null,"subMembers":null},{"members":[7,8],"relation":"article-head","head":8,"dependent":7,"verbSubkind":null,"subMembers":null},{"members":[13,16],"relation":"circumposition","head":null,"dependent":null,"verbSubkind":null,"subMembers":null},{"members":[18,19,20,21],"relation":"saying","head":null,"dependent":null,"verbSubkind":null,"subMembers":null}],"borderline":[]}

Example F [nl] — Dutch \`om ... te\` apart, split \`er ... aan\`, FVG, weather \`het\`:
Input:
language: nl
sentence: Het sneeuwde toen wij probeerden om er op tijd aan te denken en rekening te houden met de gasten.
pieces: 1:"Het" 2:"sneeuwde" 3:"toen" 4:"wij" 5:"probeerden" 6:"om" 7:"er" 8:"op" 9:"tijd" 10:"aan" 11:"te" 12:"denken" 13:"en" 14:"rekening" 15:"te" 16:"houden" 17:"met" 18:"de" 19:"gasten"
Output:
{"clauses":[{"start":1,"end":2},{"start":3,"end":5},{"start":6,"end":12},{"start":14,"end":19}],"proposals":[{"members":[1,2],"relation":"expletive","head":2,"dependent":1,"verbSubkind":null,"subMembers":null},{"members":[7,10],"relation":"split-adverb","head":null,"dependent":null,"verbSubkind":null,"subMembers":null},{"members":[8,9],"relation":"locution","head":null,"dependent":null,"verbSubkind":null,"subMembers":[[8],[9]]},{"members":[14,16,17],"relation":"locution","head":16,"dependent":null,"verbSubkind":null,"subMembers":[[14],[16],[17]]},{"members":[18,19],"relation":"article-head","head":19,"dependent":18,"verbSubkind":null,"subMembers":null}],"borderline":[]}`;
