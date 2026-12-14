import {NATIVE_LORE,NATIVE_CHAPTERS} from "./muse-content"
export type Lore = {id:string;floor:number;title:string;body:string}
export const LORE: Lore[] = [
 {id:"n1",floor:1,title:"Registre du seuil",body:"Les noms sont gravés avant les dates. Certains n’ont jamais eu de date de mort."},
 {id:"n2",floor:1,title:"Clou votif",body:"On ferme la porte avec du fer, pas avec une prière. La prière est réservée à ceux qui restent."},
 {id:"n3",floor:1,title:"Plaque du gardien",body:"Le gardien ne veille pas sur les morts. Il veille sur la dette des vivants."},
 {id:"c1",floor:2,title:"Livre des voix",body:"Le chœur devait compter les noms. Il a commencé à les répéter après la dernière messe."},
 {id:"c2",floor:2,title:"Ossuaire",body:"Des os sans crâne. Au-dessus, une place vide pour chaque nom effacé."},
 {id:"c3",floor:2,title:"Billet plié",body:"Mère, si la cloche sonne encore cette nuit, ne réponds pas."},
 {id:"a1",floor:3,title:"Compte de cendre",body:"Une fiole de cendre pour un nom rendu. Trois pour une année que la mort n’a pas prise."},
 {id:"a2",floor:3,title:"Litanie brûlée",body:"Ils disaient purifier le registre. Il ne reste que les noms des débiteurs."},
 {id:"a3",floor:3,title:"Main du fondeur",body:"Le bronze a pris l’empreinte des doigts. La cloche n’est pas vide."},
 {id:"b1",floor:4,title:"Épitaphe sans corps",body:"Le Sacristain a enterré son propre nom. Il garde celui des autres pour rester debout."},
 {id:"b2",floor:4,title:"Corde du glas",body:"Elle ne descend pas du clocher. Elle remonte de quelque chose qui écoute sous la pierre."},
 {id:"b3",floor:4,title:"Dernière note",body:"Briser le bronze ne rendra pas les morts. Cela leur rendra peut-être le silence."},
]
LORE.push(...NATIVE_LORE)
export const LORE_MAP=Object.fromEntries(LORE.map(l=>[l.id,l])) as Record<string,Lore>
export const FLOOR_INTROS=["Le premier seuil garde les noms.","Les voix se séparent de leurs corps.","La dette se paie dans la cendre.","Le bronze attend ton nom.",...NATIVE_CHAPTERS.map(c=>c.intro)]
