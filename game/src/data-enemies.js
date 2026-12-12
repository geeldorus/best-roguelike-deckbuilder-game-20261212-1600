// Named foes with readable intent patterns, events and achievements.
export const ENEMIES = [
  // act 1
  ['Pell the Pickpocket',38,1,'rogue',['atk:7','atk:5+steal','def:8','atk:9']],
  ['Soot Imp',30,1,'imp',['atk:6','buff:str2','atk:8','atk:6']],
  ['Ledger Rat',26,1,'rat',['atk:5x2','atk:7','def:6']],
  ['Cinder Hound',44,1,'hound',['atk:8','atk:6+weak','atk:10']],
  ['Tollkeeper Bram',52,1,'knight',['def:10','atk:9','atk:7','buff:str2']],
  ['Moth Accountant',34,1,'moth',['debuff:vuln2','atk:7','def:8','atk:8']],
  // act 2
  ['Sister Abacus',62,2,'nun',['atk:10','def:12','atk:8x2','buff:str2']],
  ['Glass Golem',78,2,'golem',['atk:12','def:14','atk:9+weak']],
  ['Vex the Forger',58,2,'rogue',['atk:9x2','debuff:frail','atk:13']],
  ['Thorn Widow',66,2,'spider',['poison:4','atk:10','def:10','poison:6']],
  ['Ember Revenant',70,2,'ghost',['atk:11','buff:str3','atk:8x2']],
  ['Captain Ledger',84,2,'knight',['def:12','atk:13','atk:10','buff:str2']],
  // act 3
  ['The Interest',96,3,'ghost',['atk:14','debuff:vuln2','atk:10x2','buff:str3']],
  ['Vault Serpent',104,3,'serpent',['poison:6','atk:15','def:16']],
  ['Madam Compound',92,3,'nun',['atk:12x2','def:14','buff:str3','atk:16']],
  ['Glass Executioner',98,3,'knight',['atk:17','def:12','atk:11x2']],
  ['Debt Wraith',88,3,'ghost',['debuff:weak2','atk:13','atk:13','buff:str2']],
  ['The Foreclosure',118,3,'golem',['def:18','atk:16','atk:12x2','buff:str3']],
];
export const BOSSES = [
  ['BARON CINDER, Keeper of Act I',120,'golem',['atk:12','def:16','atk:9x2','buff:str3','atk:16']],
  ['THE GILT HYDRA, Keeper of Act II',165,'serpent',['atk:11x2','poison:5','def:18','atk:18','buff:str3']],
  ['MOTHER LEDGER, Keeper of the Vault',220,'nun',['atk:15','debuff:vuln2','atk:12x2','def:20','buff:str4','atk:20']],
];
export const ELITES = [
  ['Gilded Ogre',95,'golem',['atk:14','def:12','atk:10x2']],
  ['Thorn Knight Yara',88,'knight',['def:14','atk:12','buff:str3','atk:15']],
  ['Ember Witch Sable',82,'nun',['poison:5','atk:12','debuff:weak2','atk:14']],
];
export const EVENTS = [
  ['The Burning Ledger','A ledger burns without being consumed. Its pages list debts no one remembers owing.',
    [['Read a page','Gain a random rare card, lose 6 HP'],['Warm your hands','Heal 12 HP'],['Bank its embers','Bank 15 Ember']]],
  ['A Toll of Teeth','A bridge troll demands payment in a currency you almost recognise.',
    [['Pay 40 gold','Cross safely, gain a relic'],['Fight the toll','Start an elite combat'],['Turn back','Lose 8 HP']]],
  ['The Glass Orchard','Fruit of blown glass hangs heavy. Each one rings with a different note.',
    [['Eat one','+6 Max HP'],['Sell the harvest','+70 gold'],['Shatter them all','Upgrade a random card']]],
  ['Old Mira’s Mirror','Your reflection is older, richer, and mouthing a warning.',
    [['Listen','Remove a card from your deck'],['Smash it','Gain a potion, lose 5 HP'],['Walk on','Nothing happens']]],
  ['The Ember Shrine','Pilgrims bank their embers here and walk away lighter.',
    [['Bank everything','Convert Ember to gold x2'],['Pray','Heal 16 HP'],['Steal the coals','Bank 20 Ember, gain a curse of Frail next combat']]],
  ['A Game of Ledger Dice','A hooded figure rolls bone dice. “Double or nothing, auditor.”',
    [['Bet 30 gold','50%: win 90 gold'],['Bet your Ember','50%: double your Ember'],['Decline','Heal 6 HP']]],
  ['The Flooded Vault','Water laps at sealed deposit boxes. Something glints below.',
    [['Dive','Gain a relic, lose 10 HP'],['Fish with a hook','+55 gold'],['Drain it slowly','Upgrade 2 cards']]],
  ['Thorn Market','Stalls sell memories by weight. Yours fetch a good price.',
    [['Sell a memory','Remove a card, +60 gold'],['Buy a memory','Gain a random uncommon card'],['Browse','Gain a potion']]],
  ['The Silent Auction','Bidders raise paddles without a sound. Lot 9 is your own name.',
    [['Bid 50 gold','Gain a rare card'],['Bid your Ember','Gain a relic'],['Leave','Heal 8 HP']]],
  ['Cinder Rain','Embers fall like slow snow. The road ahead glows.',
    [['Catch them','Bank 12 Ember'],['Shelter','Heal 10 HP'],['Run through','Lose 6 HP, upgrade a card']]],
  ['The Widow’s Abacus','She counts beads for the dead. “One bead is yours, dear.”',
    [['Take your bead','+8 Max HP'],['Count with her','Draw-strength: gain a power card'],['Refuse politely','+40 gold']]],
  ['A Door With No Wall','It stands in the road, locked, humming with vault-light.',
    [['Knock three times','Gain a potion and 30 gold'],['Pick the lock','50%: relic or lose 12 HP'],['Walk around','Nothing happens']]],
];
export const ACHIEVEMENTS = [
  ['First Entry','Win a combat'],['Balanced Books','Win a combat at full HP'],
  ['Ember Baron','Hold 50 unbanked Ember'],['Vault Keeper','Bank 200 Ember in one run'],
  ['Deep Diver','Push deeper 3 times in a row'],['Act I Auditor','Beat Baron Cinder'],
  ['Hydra Slayer','Beat the Gilt Hydra'],['Mother’s Ruin','Beat Mother Ledger'],
  ['Card Sharp','Own 20 cards'],['Full Ledger','Own 30 cards'],
  ['Relic Hunter','Own 6 relics'],['Museum','Own 10 relics'],
  ['Poison Pen Pal','Apply 20 Poison in one combat'],['Iron Wall','Gain 30 Block in one turn'],
  ['Big Spender','Spend 300 gold in shops'],['Ascendant','Win on Ascension 1+'],
  ['Glass Cannon','Win a combat in 2 turns'],['Marathon','Win a combat in 10+ turns'],
  ['Untouchable','Take no damage in an elite fight'],['Rich','Hold 400 gold'],
  ['Potion Master','Drink 10 potions'],['Codex Scholar','See 72 cards in the codex'],
  ['Completionist','See all 144 cards'],['Three Heroes','Start a run with each hero'],
];
export const ACT_NAMES = ['Act I — The Soot Markets','Act II — The Gilt Vaults','Act III — Mother Ledger’s Deep'];
