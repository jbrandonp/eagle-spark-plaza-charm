// Generated from Godot data by scripts/sync-muse-content.mjs. Do not edit.
import type {SkillDef,EnemyDef} from './types'
export const NATIVE_CLASS = {
  "id": "vigile",
  "name": "Vigile",
  "blurb": "Masse, givre et garde du registre.",
  "color": "#455b73",
  "baseHp": 62,
  "hpPerVit": 3.3,
  "baseMana": 40,
  "manaPerNrg": 2.7,
  "baseAr": 36,
  "move": 4.5,
  "attrs": {
    "str": 14,
    "dex": 11,
    "int": 12,
    "vit": 12,
    "nrg": 11
  },
  "weapon": "mace_bell",
  "primary": "vigile_rebuke",
  "secondary": "vigile_lantern"
} as const
export const NATIVE_SKILLS: SkillDef[] = [
  {
    "tags": [
      "mace",
      "sword"
    ],
    "weaponScale": 1.25,
    "flat": null,
    "stamina": 11,
    "mana": 0,
    "cooldown": 0.85,
    "range": 2.2,
    "arc": 115,
    "radius": 2,
    "speed": 12,
    "lifetime": 1,
    "tick": 0.5,
    "delay": 0.35,
    "pierce": 0,
    "count": 1,
    "spread": 0,
    "execute": false,
    "backstab": false,
    "isolated": false,
    "pull": 0,
    "stealth": 0,
    "consumePotion": false,
    "passive": "",
    "status": null,
    "buff": null,
    "id": "vigile_rebuke",
    "classId": "vigile",
    "tree": "Bastion",
    "name": "Rebuffade",
    "desc": "Arc de masse, coût modéré en souffle.",
    "delivery": "arc"
  },
  {
    "tags": [],
    "weaponScale": 0,
    "flat": null,
    "stamina": 0,
    "mana": 10,
    "cooldown": 9,
    "range": 2,
    "arc": 70,
    "radius": 2,
    "speed": 12,
    "lifetime": 1,
    "tick": 0.5,
    "delay": 0.35,
    "pierce": 0,
    "count": 1,
    "spread": 0,
    "execute": false,
    "backstab": false,
    "isolated": false,
    "pull": 0,
    "stealth": 0,
    "consumePotion": false,
    "passive": "",
    "status": null,
    "buff": {
      "id": "aegis",
      "dps": 0,
      "slow": 0,
      "taken": 0,
      "armor": 45,
      "dmg": 0,
      "as": 0,
      "move": 0,
      "stun": 0,
      "fear": 0
    },
    "id": "vigile_aegis",
    "classId": "vigile",
    "tree": "Bastion",
    "name": "Égide",
    "desc": "Renforce l’armure de 45 pendant six secondes.",
    "delivery": "self"
  },
  {
    "tags": [],
    "weaponScale": 0,
    "flat": {
      "type": "cold",
      "min": 7,
      "max": 10
    },
    "stamina": 0,
    "mana": 7,
    "cooldown": 0.6,
    "range": 12,
    "arc": 70,
    "radius": 2,
    "speed": 14,
    "lifetime": 1.2,
    "tick": 0.5,
    "delay": 0.35,
    "pierce": 0,
    "count": 1,
    "spread": 0,
    "execute": false,
    "backstab": false,
    "isolated": false,
    "pull": 0,
    "stealth": 0,
    "consumePotion": false,
    "passive": "",
    "status": {
      "id": "chill",
      "dps": 0,
      "slow": 0.2,
      "taken": 0,
      "armor": 0,
      "dmg": 0,
      "as": 0,
      "move": 0,
      "stun": 0,
      "fear": 0
    },
    "buff": null,
    "id": "vigile_lantern",
    "classId": "vigile",
    "tree": "Lanterne",
    "name": "Lanterne pâle",
    "desc": "Projectile de givre, ralentit la cible.",
    "delivery": "projectile"
  },
  {
    "tags": [],
    "weaponScale": 0,
    "flat": {
      "type": "cold",
      "min": 4,
      "max": 6
    },
    "stamina": 0,
    "mana": 14,
    "cooldown": 4.5,
    "range": 9,
    "arc": 70,
    "radius": 2.4,
    "speed": 12,
    "lifetime": 3,
    "tick": 0.5,
    "delay": 0.35,
    "pierce": 0,
    "count": 1,
    "spread": 0,
    "execute": false,
    "backstab": false,
    "isolated": false,
    "pull": 0,
    "stealth": 0,
    "consumePotion": false,
    "passive": "",
    "status": {
      "id": "chill",
      "dps": 0,
      "slow": 0.35,
      "taken": 0,
      "armor": 0,
      "dmg": 0,
      "as": 0,
      "move": 0,
      "stun": 0,
      "fear": 0
    },
    "buff": null,
    "id": "vigile_seal",
    "classId": "vigile",
    "tree": "Lanterne",
    "name": "Sceau d’hiver",
    "desc": "Zone froide qui ralentit de 35 %.",
    "delivery": "zone"
  },
  {
    "tags": [
      "mace",
      "sword"
    ],
    "weaponScale": 1.35,
    "flat": null,
    "stamina": 14,
    "mana": 0,
    "cooldown": 3,
    "range": 2,
    "arc": 80,
    "radius": 2,
    "speed": 12,
    "lifetime": 1,
    "tick": 0.5,
    "delay": 0.35,
    "pierce": 0,
    "count": 1,
    "spread": 0,
    "execute": false,
    "backstab": false,
    "isolated": false,
    "pull": 0,
    "stealth": 0,
    "consumePotion": false,
    "passive": "",
    "status": {
      "id": "stun",
      "dps": 0,
      "slow": 0,
      "taken": 0,
      "armor": 0,
      "dmg": 0,
      "as": 0,
      "move": 0,
      "stun": 0.7,
      "fear": 0
    },
    "buff": null,
    "id": "vigile_verdict",
    "classId": "vigile",
    "tree": "Verdict",
    "name": "Verdict",
    "desc": "Frappe de masse, étourdit 0,7 s.",
    "delivery": "arc"
  },
  {
    "tags": [
      "mace",
      "sword"
    ],
    "weaponScale": 1.55,
    "flat": null,
    "stamina": 16,
    "mana": 0,
    "cooldown": 2.4,
    "range": 2,
    "arc": 60,
    "radius": 2,
    "speed": 12,
    "lifetime": 1,
    "tick": 0.5,
    "delay": 0.35,
    "pierce": 0,
    "count": 1,
    "spread": 0,
    "execute": true,
    "backstab": false,
    "isolated": false,
    "pull": 0,
    "stealth": 0,
    "consumePotion": false,
    "passive": "",
    "status": null,
    "buff": null,
    "id": "vigile_sentence",
    "classId": "vigile",
    "tree": "Verdict",
    "name": "Sentence",
    "desc": "Coup concentré, plus puissant sous 30 % de vie.",
    "delivery": "arc"
  }
]
export const NATIVE_UNLOCKS: Record<string,number> = {
  "vigile_rebuke": 1,
  "vigile_aegis": 3,
  "vigile_lantern": 1,
  "vigile_seal": 3,
  "vigile_verdict": 2,
  "vigile_sentence": 5
}
export const NATIVE_FLOORS = [
  {
    "id": "flooded_choir",
    "name": "Chœur noyé",
    "rooms": [
      7,
      8
    ],
    "foes": [
      "drowned",
      "crypt_bat"
    ],
    "guardian": "drowned",
    "act": 2,
    "index": 5,
    "trap": 0.03,
    "boss": false,
    "mutator": null
  },
  {
    "id": "cistern",
    "name": "Citerne des serments",
    "rooms": [
      8,
      9
    ],
    "foes": [
      "drowned",
      "brine_oracle",
      "grave_brute"
    ],
    "guardian": "tide_warden",
    "boss": true,
    "act": 2,
    "index": 6,
    "trap": 0.03,
    "mutator": "mourning"
  },
  {
    "id": "nameless_archive",
    "name": "Archives sans nom",
    "rooms": [
      8,
      9
    ],
    "foes": [
      "name_eater",
      "brine_oracle"
    ],
    "guardian": "name_eater",
    "act": 3,
    "index": 7,
    "trap": 0.03,
    "boss": false,
    "mutator": null
  },
  {
    "id": "ossuary_crown",
    "name": "Couronne des oubliés",
    "rooms": [
      8,
      9
    ],
    "foes": [
      "name_eater",
      "grave_brute",
      "ash_cultist"
    ],
    "guardian": "hollow_regent",
    "boss": true,
    "act": 3,
    "index": 8,
    "trap": 0.03,
    "mutator": "mourning"
  },
  {
    "id": "silent_foundry",
    "name": "Fonderie silencieuse",
    "rooms": [
      7,
      8
    ],
    "foes": [
      "ink_wraith",
      "grave_brute"
    ],
    "guardian": "ink_wraith",
    "act": 4,
    "index": 9,
    "trap": 0.03,
    "boss": false,
    "mutator": null
  },
  {
    "id": "last_registry",
    "name": "Dernier registre",
    "rooms": [
      8,
      9
    ],
    "foes": [
      "ink_wraith",
      "brine_oracle",
      "bone_thrall"
    ],
    "guardian": "iron_archivist",
    "boss": true,
    "act": 4,
    "index": 10,
    "trap": 0.03,
    "mutator": "mourning"
  }
]
export const NATIVE_ENEMIES: Record<string,EnemyDef> = {
  "drowned": {
    "id": "drowned",
    "name": "Noyé du chœur",
    "hp": 42,
    "defense": 10,
    "armor": 7,
    "dmg": [
      5.1,
      6.8999999999999995
    ],
    "dmgType": "cold",
    "move": 3,
    "aggro": 8,
    "range": 1.55,
    "home": 5,
    "xpRank": 1,
    "attack": "circle",
    "telegraph": 0.42,
    "recover": 0.75,
    "radius": 0.45,
    "color": "#7197a0"
  },
  "brine_oracle": {
    "id": "brine_oracle",
    "name": "Oracle de saumure",
    "hp": 32,
    "defense": 11,
    "armor": 4,
    "dmg": [
      5.95,
      8.049999999999999
    ],
    "dmgType": "cold",
    "move": 2.6,
    "aggro": 8,
    "range": 7,
    "home": 6,
    "xpRank": 1,
    "attack": "projectile",
    "telegraph": 0.55,
    "recover": 0.9,
    "radius": 0.45,
    "color": "#4b9d92"
  },
  "tide_warden": {
    "id": "tide_warden",
    "name": "Gardien des eaux",
    "hp": 520,
    "defense": 18,
    "armor": 19,
    "dmg": [
      11.9,
      16.099999999999998
    ],
    "dmgType": "cold",
    "move": 2.8,
    "aggro": 30,
    "range": 2.2,
    "home": 6,
    "xpRank": 25,
    "attack": "boss",
    "telegraph": 0.65,
    "recover": 1.5,
    "radius": 0.72,
    "color": "#467b91"
  },
  "name_eater": {
    "id": "name_eater",
    "name": "Dévore-nom",
    "hp": 48,
    "defense": 13,
    "armor": 6,
    "dmg": [
      6.8,
      9.2
    ],
    "dmgType": "shadow",
    "move": 4.2,
    "aggro": 8,
    "range": 1.5,
    "home": 7,
    "xpRank": 1,
    "attack": "circle",
    "telegraph": 0.38,
    "recover": 0.75,
    "radius": 0.45,
    "color": "#77658e"
  },
  "hollow_regent": {
    "id": "hollow_regent",
    "name": "Régent creux",
    "hp": 520,
    "defense": 22,
    "armor": 24,
    "dmg": [
      10.2,
      13.799999999999999
    ],
    "dmgType": "physical",
    "move": 3,
    "aggro": 30,
    "range": 2,
    "home": 8,
    "xpRank": 25,
    "attack": "boss",
    "telegraph": 0.6,
    "recover": 1.65,
    "radius": 0.72,
    "color": "#b5a2c6"
  },
  "ink_wraith": {
    "id": "ink_wraith",
    "name": "Spectre d’encre",
    "hp": 55,
    "defense": 14,
    "armor": 8,
    "dmg": [
      6.8,
      9.2
    ],
    "dmgType": "shadow",
    "move": 3.8,
    "aggro": 8,
    "range": 1.55,
    "home": 9,
    "xpRank": 1,
    "attack": "circle",
    "telegraph": 0.48,
    "recover": 0.85,
    "radius": 0.45,
    "color": "#51677d"
  },
  "iron_archivist": {
    "id": "iron_archivist",
    "name": "Archiviste de fer",
    "hp": 640,
    "defense": 22,
    "armor": 24,
    "dmg": [
      11.049999999999999,
      14.95
    ],
    "dmgType": "cold",
    "move": 2.6,
    "aggro": 30,
    "range": 2.1,
    "home": 10,
    "xpRank": 25,
    "attack": "boss",
    "telegraph": 0.65,
    "recover": 1.7,
    "radius": 0.72,
    "color": "#9cbbc5"
  }
}
export const NATIVE_CHAPTERS = [
  {
    "floor": 5,
    "title": "Ce que l’eau retient",
    "objective": "Vaincre le Noyé du chœur",
    "intro": "Sous le bronze, une rivière porte les noms que Veyre a tus.",
    "after": "Une main d’eau te désigne la citerne.",
    "hint": "Les noyés ralentissent le rythme du combat ; les oracles menacent à distance."
  },
  {
    "floor": 6,
    "title": "Les serments sous l’eau",
    "objective": "Vaincre le Gardien des eaux",
    "intro": "Le gardien a fait de son propre serment une digue.",
    "after": "L’eau retrouve son cours. Les registres effacés se découvrent.",
    "hint": "Le gardien annonce des vagues linéaires. Traverse-les latéralement."
  },
  {
    "floor": 7,
    "title": "Les noms absents",
    "objective": "Vaincre le Dévore-nom",
    "intro": "Les archives contiennent des places vides dont la poussière refuse de tomber.",
    "after": "Les marges conduisent à une couronne sans visage.",
    "hint": "Les dévore-nom sont mobiles ; garde du souffle pour leur échapper."
  },
  {
    "floor": 8,
    "title": "La couronne vide",
    "objective": "Vaincre le Régent creux",
    "intro": "Un roi que nul n’a nommé exige que tous les autres se taisent.",
    "after": "Le dernier registre est libre. Les vestiges peuvent désormais être éprouvés.",
    "hint": "Le régent combine cercles, lignes et invocations."
  },
  {
    "floor": 9,
    "title": "La forge des marges",
    "objective": "Vaincre le Spectre d’encre",
    "intro": "Les registres rendus portent une dernière marge, tracée dans le métal.",
    "after": "L’encre s’éteint. Le dernier atelier s’ouvre.",
    "hint": "Les spectres sont mobiles. Garde une esquive en réserve."
  },
  {
    "floor": 10,
    "title": "Le dernier registre",
    "objective": "Vaincre l’Archiviste de fer",
    "intro": "Il conserve les noms que même les rois avaient oubliés.",
    "after": "Le registre est enfin vide de dettes.",
    "hint": "Écarte-toi des lignes froides puis frappe durant la récupération."
  }
]
export const NATIVE_LORE = [
  {
    "id": "w1",
    "floor": 5,
    "title": "Chant sous l’eau",
    "body": "La rivière ne répétait que les noms que personne ne prononçait."
  },
  {
    "id": "w2",
    "floor": 6,
    "title": "Digue votive",
    "body": "Il avait promis de retenir les morts. Les morts avaient compris autrement."
  },
  {
    "id": "r1",
    "floor": 7,
    "title": "Marge effacée",
    "body": "On n’efface pas un nom. On efface ceux qui pourraient le dire."
  },
  {
    "id": "r2",
    "floor": 8,
    "title": "Couronne creuse",
    "body": "Le roi n’avait ni visage ni tombe. Il ne possédait que les absences."
  },
  {
    "id": "e1",
    "floor": 9,
    "title": "Marge de fer",
    "body": "La dernière dette n’avait pas de débiteur : elle était devenue une loi."
  },
  {
    "id": "e2",
    "floor": 10,
    "title": "Feuillet libre",
    "body": "Le nom n’est ni une clé ni une monnaie. Il est une mémoire confiée aux vivants."
  }
]
export const NATIVE_ENDGAME = {
  "start": 7,
  "maximumTier": 20,
  "hpPerTier": 0.13,
  "damagePerTier": 0.07,
  "magicFindPerTier": 5
}
export const NATIVE_CRAFT = {
  "version": 1,
  "salvage": [
    1,
    3,
    7,
    12,
    0
  ],
  "enchant": {
    "gold": 25,
    "essence": 5
  },
  "promote": {
    "gold": 65,
    "essence": 12
  },
  "specializations": [
    {
      "classId": "ashen",
      "tree": "Entaille",
      "id": "bourreau",
      "name": "Bourreau",
      "condition": "physical",
      "damage": 0.15,
      "armor": 0,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "ashen",
      "tree": "Rempart",
      "id": "sentinelle",
      "name": "Sentinelle",
      "condition": "",
      "damage": 0,
      "armor": 30,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "ashen",
      "tree": "Cri",
      "id": "heraut",
      "name": "Héraut",
      "condition": "",
      "damage": 0.08,
      "armor": 0,
      "ias": 0.1,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "lector",
      "tree": "Sceau",
      "id": "incendiaire",
      "name": "Incendiaire",
      "condition": "fire",
      "damage": 0.18,
      "armor": 0,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "lector",
      "tree": "Ruine",
      "id": "architecte",
      "name": "Architecte de ruine",
      "condition": "zone",
      "damage": 0.2,
      "armor": 0,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "lector",
      "tree": "Maléfice",
      "id": "anatheme",
      "name": "Anathème",
      "condition": "shadow",
      "damage": 0.18,
      "armor": 0,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "nightwire",
      "tree": "Lame",
      "id": "duelliste",
      "name": "Duelliste",
      "condition": "physical",
      "damage": 0.13,
      "armor": 0,
      "ias": 0.04,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "nightwire",
      "tree": "Trait",
      "id": "aiguille",
      "name": "Aiguille",
      "condition": "projectile",
      "damage": 0.17,
      "armor": 0,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "nightwire",
      "tree": "Alchimie",
      "id": "distillateur",
      "name": "Distillateur",
      "condition": "poison",
      "damage": 0.22,
      "armor": 0,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "vigile",
      "tree": "Bastion",
      "id": "vigile_bastion",
      "name": "Porte-registre",
      "condition": "",
      "damage": 0,
      "armor": 24,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "vigile",
      "tree": "Lanterne",
      "id": "vigile_lumiere",
      "name": "Porte-lanterne",
      "condition": "cold",
      "damage": 0.17,
      "armor": 0,
      "ias": 0,
      "unlock": 7,
      "price": 80
    },
    {
      "classId": "vigile",
      "tree": "Verdict",
      "id": "vigile_juge",
      "name": "Juge des morts",
      "condition": "physical",
      "damage": 0.14,
      "armor": 0,
      "ias": 0.04,
      "unlock": 7,
      "price": 80
    }
  ]
}
