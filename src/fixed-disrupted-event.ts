import type { AdventureLength } from './adventure-settings';
import type { AdventureWorld } from './adventure-world';
import type { ContentCharacter, ContentClue, ContentItem, ContentPlace, PuzzleFamily } from './content/format';
import type { FixedAdventure, FixedAdventureId } from './fixed-adventures';
import { linkEndingProof } from './adventure-proof';

interface StepSpec {
  readonly id: string;
  readonly placeId: string;
  readonly family: PuzzleFamily;
  readonly prompt: string;
  readonly completion: string;
  readonly itemIds: readonly string[];
  readonly clueIds?: readonly string[];
  readonly gives?: readonly string[];
  readonly factId: string;
  readonly fact: string;
  readonly entityRefs?: FixedAdventure['proof']['facts'][number]['entityRefs'];
}

interface RunSpec {
  readonly id: FixedAdventureId;
  readonly length: AdventureLength;
  readonly shareWord: string;
  readonly name: string;
  readonly introduction: string;
  readonly objective: string;
  readonly ending: string;
  readonly endingProof: string;
  readonly places: readonly ContentPlace[];
  readonly characters: readonly ContentCharacter[];
  readonly items: readonly ContentItem[];
  readonly clues: readonly ContentClue[];
  readonly steps: readonly StepSpec[];
}

const shortRun: RunSpec = {
  id: 'disrupted-event-short',
  length: 'short',
  shareWord: 'disruptedeventshort',
  name: 'The Jam-and-Jingles Fete',
  introduction: [
    'The village fete should be starting with a brass chorus and a jam judging, but the bandstand canopy will not rise. Etta Mallow suspects a prank; the crowd mostly suspects the missing crank.',
  ].join(' '),
  objective: 'Explain why the bandstand crank vanished, recover it and use it to start the fete.',
  ending: [
    'Pip used the brass crank to rescue a cake trolley whose caster had snapped. The resulting delay stopped the bandstand canopy opening. You recovered the crank and fitted it back into the stand, so the brass chorus begins and the cakes remain safe.',
  ].join(' '),
  endingProof: 'Pip used the brass crank to rescue a cake trolley whose caster had snapped. The resulting delay stopped the bandstand canopy opening. You recovered the crank and fitted it back into the stand, so the brass chorus begins and the cakes remain safe.',
  places: [
    { id: 'fete-gate', name: 'Fete gate', description: ['Etta has tied a ribbon around the locked programme board and is pretending that this is normal.'] },
    { id: 'bandstand', name: 'Bandstand', description: ['The canopy hangs shut above an empty brass crank socket.'] },
    { id: 'bakehouse', name: 'Village bakehouse', description: ['Pip is icing buns with the solemn face of a person waiting for questions.'] },
    { id: 'orchard-lane', name: 'Orchard lane', description: ['A pair of jammy wheel tracks curves towards the allotments.'] },
    { id: 'repair-bench', name: 'Repair bench', description: ['A snapped caster and a small pile of useful washers share a tea towel.'] },
    { id: 'prop-shed', name: 'Fete prop shed', description: ['Painted flags are labelled in order, except for one box marked CRISIS.'] },
    { id: 'tea-tent', name: 'Tea tent', description: ['A kettle whistles while the cake trolley sits perfectly still.'] },
    { id: 'fete-field', name: 'Fete field', description: ['The crowd waits by the bandstand rail, ready to cheer at almost anything.'] },
  ],
  characters: [
    {
      id: 'etta',
      name: 'Etta Mallow',
      placeId: 'fete-gate',
      description: ['Etta organises the fete with a whistle, three pencils and no patience for mysteries.'],
      motive: ['She wants the event started without accusing an innocent helper.'],
      conversations: [
        { id: 'delay', label: 'The delay', aliases: ['crank', 'fete'], response: ['The canopy cannot rise without its crank. A jammy note was found by the empty socket.'] },
      ],
    },
    {
      id: 'pip',
      name: 'Pip Alder',
      placeId: 'bakehouse',
      description: ['Pip keeps arranging and rearranging a tray of apricot buns.'],
      motive: ['He took the crank in a hurry to rescue the prize cakes and hopes to explain before anyone calls it sabotage.'],
      conversations: [
        { id: 'trolley', label: 'The cake trolley', aliases: ['crank', 'cakes'], response: ['A caster snapped on the lane. I used what I could reach, then left the crank with the props.'] },
      ],
    },
    {
      id: 'nell',
      name: 'Nell Moss',
      placeId: 'tea-tent',
      description: ['Nell guards the prize cakes with a wooden spoon.'],
      motive: ['She wants the cakes delivered safely and the crowd distracted by music.'],
    },
  ],
  items: [
    { id: 'jammy-note', placeId: 'bandstand', name: 'Jammy repair note', description: ['The note says, “Trolley first. Return brass crank after judging supplies are safe.” A flour thumb covers the signature.'] },
    { id: 'broken-caster', name: 'Broken caster', description: ['The wheel from the cake trolley has snapped cleanly through its mount.'] },
    { id: 'prop-chit', name: 'Prop-shed chit', description: ['Pip signed this chit when he left the borrowed crank in the crisis box.'] },
    { id: 'brass-crank', name: 'Brass crank', description: ['The polished crank fits the bandstand canopy and smells faintly of raspberry jam.'] },
  ],
  clues: [
    { id: 'flour-sample', placeId: 'bakehouse', name: 'Flour thumbprint', text: ['The flour-marked thumb on the note matches the print Pip left while icing apricot buns.'] },
    { id: 'wheel-rut', placeId: 'orchard-lane', name: 'Trolley rut', text: ['The jam cart’s wheel collapsed beside the incline to the bakehouse, not beside the bandstand.'] },
    { id: 'safe-cakes', placeId: 'tea-tent', name: 'Safe cake tray', text: ['Nell’s prize cakes arrived whole because the trolley was braced before the final bend.'] },
  ],
  steps: [
    {
      id: 'identify-rescuer', placeId: 'bakehouse', family: 'compare-clues',
      prompt: 'Compare the jammy note with the flour marks at the bakehouse.',
      completion: 'The thumbprints match Pip. He moved the crank, and he was not trying to ruin the fete.',
      itemIds: ['jammy-note'], clueIds: ['flour-sample'], gives: ['broken-caster'], factId: 'pip-moved-crank',
      fact: 'Pip moved the bandstand crank.',
    },
    {
      id: 'prove-trolley-emergency', placeId: 'repair-bench', family: 'compare-clues',
      prompt: 'Use the broken caster to test whether the crank was taken for a real emergency.',
      completion: 'The snapped caster and wheel track show that Pip used the crank to keep the cake trolley upright.',
      itemIds: ['broken-caster'], clueIds: ['wheel-rut'], gives: ['prop-chit'], factId: 'cake-trolley-rescue',
      fact: 'Pip used the crank to rescue a cake trolley after its caster broke.',
    },
    {
      id: 'recover-crank', placeId: 'prop-shed', family: 'read-clue',
      prompt: 'Use the signed chit to find the borrowed crank.',
      completion: 'The crisis box contains the crank. It is safe, polished and still carrying a dab of jam.',
      itemIds: ['prop-chit'], gives: ['brass-crank'], factId: 'crank-recovered',
      fact: 'The player recovered the borrowed brass crank from the prop shed.',
    },
    {
      id: 'restore-bandstand', placeId: 'fete-field', family: 'use-item',
      prompt: 'Fit the brass crank back into the bandstand.',
      completion: 'You turn the crank. The canopy rises, the bunting straightens and the band raises its instruments.',
      itemIds: ['brass-crank'], clueIds: ['safe-cakes'], factId: 'event-restored',
      fact: 'The player refitted the crank and restored the bandstand so the fete could begin.',
    },
  ],
};

const mediumRun: RunSpec = {
  id: 'disrupted-event-medium',
  length: 'medium',
  shareWord: 'disruptedeventmedium',
  name: 'The Case of the Vanishing Crank',
  introduction: [
    'The Jam-and-Jingles fete has two emergencies: its bandstand is sealed shut and three raffle crates are missing from the judging line. Etta wants the culprit found before the mayor arrives.',
  ].join(' '),
  objective: 'Explain the interrupted set-up, coordinate the repairs and restore the bandstand and judging line.',
  ending: [
    'Pip removed the crank during a real cake-trolley rescue caused by a loose raffle crate and a short caster pin. You proved the sequence, repaired the trolley, recovered and tested the crank, then returned the start bell so the band and judging could begin together.',
  ].join(' '),
  endingProof: 'Pip removed the crank during a real cake-trolley rescue caused by a loose raffle crate and a short caster pin. You proved the sequence, repaired the trolley, recovered and tested the crank, then returned the start bell so the band and judging could begin together.',
  places: [
    { id: 'fete-gate', name: 'Fete gate', description: ['A crooked queue begins under a sign that says Do not queue yet.'] },
    { id: 'bandstand', name: 'Bandstand', description: ['The canopy is closed and the brass crank socket is empty.'] },
    { id: 'bakehouse', name: 'Village bakehouse', description: ['Pip waits beside three buns that are being iced into false evidence.'] },
    { id: 'flour-store', name: 'Flour store', description: ['A delivery book records each crate sent to the fete.'] },
    { id: 'orchard-lane', name: 'Orchard lane', description: ['Jammy wheel marks end at a sharp bend.'] },
    { id: 'repair-bench', name: 'Repair bench', description: ['The cake trolley waits on a jack made from two sturdy cookbooks.'] },
    { id: 'printery', name: 'Little printery', description: ['A stack of labels has “raffle” printed upside down and “jam” right side up.'] },
    { id: 'clock-kiosk', name: 'Clock kiosk', description: ['The council clock keeps excellent time in the wrong direction.'] },
    { id: 'committee-hut', name: 'Committee hut', description: ['A checked inventory lists every borrowed tool except the one borrowed in a panic.'] },
    { id: 'bicycle-shed', name: 'Bicycle shed', description: ['Hettie is matching spare nuts to labelled jars by colour.'] },
    { id: 'tea-tent', name: 'Tea tent', description: ['Nell checks the cakes while a rogue droplet of tea chases a spoon.'] },
    { id: 'prop-shed', name: 'Fete prop shed', description: ['Every box has two labels, one useful and one provided by a committee.'] },
    { id: 'field-kitchen', name: 'Field kitchen', description: ['The repaired trolley is parked beside a packet labelled spare confidence.'] },
    { id: 'music-room', name: 'Music room', description: ['The band sorts silent instruments into an unexpectedly noisy pile.'] },
    { id: 'allotment', name: 'Community allotment', description: ['A wheelbarrow stands beside the fence, full of washed raffle crates.'] },
    { id: 'fete-field', name: 'Fete field', description: ['The waiting crowd has started humming to fill the silence.'] },
  ],
  characters: [
    {
      id: 'etta', name: 'Etta Mallow', placeId: 'fete-gate',
      description: ['Etta holds the event timetable with two bulldog clips.'],
      motive: ['She wants a single explanation that makes the repairs defensible to the committee.'],
    },
    {
      id: 'pip', name: 'Pip Alder', placeId: 'bakehouse',
      description: ['Pip is covered in enough flour to make denial impossible.'],
      motive: ['He borrowed the crank to save the cakes and is afraid the committee will call it theft.'],
      conversations: [
        { id: 'crank', label: 'The missing crank', aliases: ['trolley'], response: ['I moved it after the caster pin came out. Hettie knows the right replacement, but I left the crank in the prop shed.'] },
      ],
    },
    {
      id: 'hettie', name: 'Hettie Wheel', placeId: 'bicycle-shed',
      description: ['Hettie repairs bicycles and refuses to let a wheel decide the day.'],
      motive: ['She wants the trolley fixed correctly before the crank returns to the bandstand.'],
    },
    {
      id: 'nell', name: 'Nell Moss', placeId: 'tea-tent',
      description: ['Nell can carry four teapots and still point at a timetable.'],
      motive: ['She needs the trolley, band and judging line ready without another dropped sponge.'],
    },
  ],
  items: [
    { id: 'flour-token', placeId: 'bandstand', name: 'Flour-covered token', description: ['A round baker’s token was pressed into the jam beside the crank socket.'] },
    { id: 'caster-pin', name: 'Short caster pin', description: ['An undersized pin fell from the trolley wheel just before the bend.'] },
    { id: 'delivery-slip', name: 'Raffle delivery slip', description: ['The slip shows three wooden crates were loaded onto the cake trolley.'] },
    { id: 'lock-register', name: 'Lock register', description: ['The register records the prop-shed lock opening during Pip’s rescue.'] },
    { id: 'spare-axle', name: 'Spare axle', description: ['A sound axle in the right length, with a slightly judgemental shine.'] },
    { id: 'prop-chit', name: 'Prop storage chit', description: ['Pip’s signed chit points to the box where the crank is stored.'] },
    { id: 'brass-crank', name: 'Brass crank', description: ['The cleaned crank is ready to return to the bandstand.'] },
    { id: 'start-bell', name: 'Start bell', description: ['The event bell has to be returned after the bandstand is made safe.'] },
  ],
  clues: [
    { id: 'baker-mark', placeId: 'bakehouse', name: 'Baker’s mark', text: ['The token is one of Pip’s numbered bakehouse tokens.'] },
    { id: 'wheel-gouge', placeId: 'repair-bench', name: 'Wheel gouge', text: ['The short pin twisted free because the caster was loaded past its marked line.'] },
    { id: 'clock-card', placeId: 'clock-kiosk', name: 'Clock repair card', text: ['The card fixes the event time, proving the crank was moved after the trolley trouble began.'] },
    { id: 'committee-count', placeId: 'printery', name: 'Crate count', text: ['The three raffle crates on the delivery sheet match the extra load on the cake trolley.'] },
    { id: 'safe-test', placeId: 'field-kitchen', name: 'Trolley test', text: ['The repaired trolley rolls in a straight line with Nell’s cake tin aboard.'] },
  ],
  steps: [
    {
      id: 'identify-borrower', placeId: 'bakehouse', family: 'compare-clues',
      prompt: 'Match the flour-covered token to its baker.',
      completion: 'The token matches Pip’s bakehouse set. Pip moved the crank, but the token does not prove why.',
      itemIds: ['flour-token'], clueIds: ['baker-mark'], gives: ['caster-pin'], factId: 'pip-moved-crank',
      fact: 'Pip moved the missing bandstand crank.',
    },
    {
      id: 'prove-caster-failure', placeId: 'repair-bench', family: 'compare-clues',
      prompt: 'Use the short caster pin to test the trolley damage.',
      completion: 'The pin failed under load. Pip needed a strong lever before the cake trolley tipped.',
      itemIds: ['caster-pin'], clueIds: ['wheel-gouge'], gives: ['delivery-slip'], factId: 'trolley-needed-rescue',
      fact: 'The cake trolley needed an urgent rescue when its caster pin failed.',
      entityRefs: [{ kind: 'item', id: 'caster-pin' }],
    },
    {
      id: 'trace-overload', placeId: 'printery', family: 'read-clue',
      prompt: 'Use the delivery slip to work out why the trolley was overloaded.',
      completion: 'The raffle crates were incorrectly stacked with the cakes, making the caster take twice its planned load.',
      itemIds: ['delivery-slip'], clueIds: ['committee-count'], gives: ['lock-register'], factId: 'raffle-crates-overloaded',
      fact: 'Misrouted raffle crates overloaded the cake trolley and caused the caster to fail.',
    },
    {
      id: 'clear-sabotage-theory', placeId: 'committee-hut', family: 'compare-clues',
      prompt: 'Check the lock register against the rescue times.',
      completion: 'The prop-shed lock opened after the trolley accident. There was no earlier theft or sabotage.',
      itemIds: ['lock-register'], clueIds: ['clock-card'], gives: ['spare-axle'], factId: 'rescue-not-sabotage',
      fact: 'The timing proves Pip’s removal of the crank followed a real trolley accident rather than sabotage.',
    },
    {
      id: 'repair-trolley', placeId: 'bicycle-shed', family: 'help-character',
      prompt: 'Give Hettie the spare axle so she can direct a sound trolley repair.',
      completion: 'Hettie fits the axle and checks the clearance. The trolley can now carry the cakes without borrowing another bandstand tool.',
      itemIds: ['spare-axle'], gives: ['prop-chit'], factId: 'trolley-repaired',
      fact: 'The player coordinated with Hettie to repair the trolley safely.',
    },
    {
      id: 'recover-crank', placeId: 'prop-shed', family: 'read-clue',
      prompt: 'Use the signed prop chit to collect the missing crank.',
      completion: 'The crisis box opens. The crank is clean, intact and ready for its proper job.',
      itemIds: ['prop-chit'], gives: ['brass-crank'], factId: 'crank-recovered',
      fact: 'The player recovered the borrowed crank from the prop shed.',
    },
    {
      id: 'raise-bandstand', placeId: 'field-kitchen', family: 'use-item',
      prompt: 'Test and return the brass crank at the bandstand connection.',
      completion: 'You check the crank, fit it at the stand and raise the canopy without straining the repaired trolley.',
      itemIds: ['brass-crank'], clueIds: ['safe-test'], gives: ['start-bell'], factId: 'bandstand-restored',
      fact: 'The player tested and refitted the crank, restoring the bandstand canopy.',
    },
    {
      id: 'ring-start-bell', placeId: 'fete-field', family: 'use-item',
      prompt: 'Return the start bell and signal that set-up is complete.',
      completion: 'You ring the bell. The band tunes up, the judges open their books and the cake trolley rolls into place.',
      itemIds: ['start-bell'], factId: 'fete-restarted',
      fact: 'The player returned the start bell and explicitly restarted the fete.',
    },
  ],
};

const longRun: RunSpec = {
  id: 'disrupted-event-long',
  length: 'long',
  shareWord: 'disruptedeventlong',
  name: 'The Brass Crank Conspiracy',
  introduction: [
    'The Jam-and-Jingles fete is stalled in three directions: the bandstand is shut, the cake trolley is crippled and the programme has gone to the wrong tents. Someone has put the brass crank in a most inconvenient place.',
  ].join(' '),
  objective: 'Trace each disruption, coordinate the helpers and explicitly restore the stage, programme and opening bell.',
  ending: [
    'The disruptions came from one rushed cake rescue: raffle crates overloaded a trolley, a caster pin failed and Pip used the bandstand crank to stop the cakes tipping. A stopped clock and mixed labels hid the timeline, not a conspiracy. You arranged the axle repair, recovered and tested the crank, restored the stage and returned the programme, clapper and start bell. The fete begins with everyone knowing what actually happened.',
  ].join(' '),
  endingProof: 'The disruptions came from one rushed cake rescue: raffle crates overloaded a trolley, a caster pin failed and Pip used the bandstand crank to stop the cakes tipping. A stopped clock and mixed labels hid the timeline, not a conspiracy. You arranged the axle repair, recovered and tested the crank, restored the stage and returned the programme, clapper and start bell. The fete begins with everyone knowing what actually happened.',
  places: [
    { id: 'fete-gate', name: 'Fete gate', description: ['The queue is already debating whether a delayed fete is still a fete.'] },
    { id: 'bakehouse', name: 'Village bakehouse', description: ['Pip has baked a careful apology and left the label blank.'] },
    { id: 'orchard-lane', name: 'Orchard lane', description: ['A deep rut crosses the route used by the cake trolley.'] },
    { id: 'repair-bench', name: 'Repair bench', description: ['The trolley rests on two cookbooks and a very patient brick.'] },
    { id: 'flour-store', name: 'Flour store', description: ['Sacks and raffle crates share the floor, but not a sensible filing system.'] },
    { id: 'allotment', name: 'Community allotment', description: ['Three clean raffle crates wait beside the beans.'] },
    { id: 'committee-hut', name: 'Committee hut', description: ['The committee files contain one answer and seventeen meetings about answers.'] },
    { id: 'clock-kiosk', name: 'Clock kiosk', description: ['A cheerful sign insists that the stopped clock is being traditional.'] },
    { id: 'tea-tent', name: 'Tea tent', description: ['Nell keeps the prize cakes level with the help of a folded tea towel.'] },
    { id: 'bicycle-shed', name: 'Bicycle shed', description: ['Hettie measures a bent pin against three possible replacements.'] },
    { id: 'field-kitchen', name: 'Field kitchen', description: ['The cake trolley has acquired a replacement wheel and cautious optimism.'] },
    { id: 'tool-store', name: 'Tool store', description: ['A picture of every tool hangs above an empty hook shaped like a crank.'] },
    { id: 'prop-shed', name: 'Fete prop shed', description: ['The crisis box rattles as though pleased to be noticed.'] },
    { id: 'village-library', name: 'Village library', description: ['The old event file explains how the bandstand mechanism should sound.'] },
    { id: 'bandstand', name: 'Bandstand', description: ['The shut canopy traps three violin bows and one excellent secret.'] },
    { id: 'flower-tent', name: 'Flower tent', description: ['A giant sunflower leans over the prize table as if judging it.'] },
    { id: 'printery', name: 'Little printery', description: ['Programme pages are stacked beside raffle labels from last year.'] },
    { id: 'score-table', name: 'Score table', description: ['Judging sheets and brass-band rosters lie in two impressively wrong piles.'] },
    { id: 'duck-pond', name: 'Duck pond path', description: ['Two ducks inspect the discarded blue labels with serious disapproval.'] },
    { id: 'marquee', name: 'Judging marquee', description: ['The judges have polished their pencils but not committed to sitting down.'] },
    { id: 'parcel-office', name: 'Parcel office', description: ['A parcel is labelled JAM AND JINGLES in every direction.'] },
    { id: 'bell-gallery', name: 'Bell gallery', description: ['The opening bell waits without its clapper, giving no useful opinions.'] },
    { id: 'music-room', name: 'Music room', description: ['The band is practising the rhythm of tapping its feet.'] },
    { id: 'fete-field', name: 'Fete field', description: ['The crowd cheers every time a helper carries a tool towards the bandstand.'] },
  ],
  characters: [
    {
      id: 'etta', name: 'Etta Mallow', placeId: 'fete-gate',
      description: ['Etta is holding six clipboards, one for each rumour.'],
      motive: ['She wants the real sequence proved so helpers do not blame one another.'],
    },
    {
      id: 'pip', name: 'Pip Alder', placeId: 'bakehouse',
      description: ['Pip watches the door while dusting an iced apology with more flour.'],
      motive: ['He chose the cakes over the bandstand in a hurry and wants everyone to know the rescue was necessary.'],
      conversations: [
        { id: 'rescue', label: 'The rescue', aliases: ['crank', 'trolley'], response: ['The caster failed with the cakes aboard. I used the crank as a brace, left it in the crisis box and ran for Hettie.'] },
      ],
    },
    {
      id: 'hettie', name: 'Hettie Wheel', placeId: 'bicycle-shed',
      description: ['Hettie has a measured quietness that makes broken wheels confess.'],
      motive: ['She wants to fit a proper axle before anyone returns tools to another event crew.'],
    },
    {
      id: 'nell', name: 'Nell Moss', placeId: 'tea-tent',
      description: ['Nell has protected the winning cake from rain, wheels and one impatient goose.'],
      motive: ['She will release the cake trolley only after the repair has been tested.'],
    },
    {
      id: 'mara', name: 'Mara Quill', placeId: 'printery',
      description: ['Mara prints straight labels and has strong opinions about untidy handwriting.'],
      motive: ['She needs the programme returned before the judges read the raffle results aloud.'],
    },
    {
      id: 'ollie', name: 'Ollie Bell', placeId: 'bell-gallery',
      description: ['Ollie carries the only event whistle that is louder than Etta’s.'],
      motive: ['He wants the clapper returned and will not ring an incomplete warning.'],
    },
  ],
  items: [
    { id: 'flour-token', placeId: 'fete-gate', name: 'Flour-covered token', description: ['A bakehouse token is stuck in jam beside the locked programme board.'] },
    { id: 'caster-pin', name: 'Short caster pin', description: ['The trolley pin is short, bent and very free from its wheel.'] },
    { id: 'delivery-slip', name: 'Raffle delivery slip', description: ['Three heavy raffle crates were added to the cake load at the last minute.'] },
    { id: 'clock-tag', name: 'Stopped-clock tag', description: ['A repair tag fixes the clock stop between the trolley alarm and Pip’s tool run.'] },
    { id: 'witness-card', name: 'Helpers’ witness card', description: ['Etta, Nell and Pip each wrote down the same emergency in three different handwritings.'] },
    { id: 'spare-axle', name: 'Spare axle', description: ['The long replacement axle is rated for the full cake trolley.'] },
    { id: 'prop-chit', name: 'Crisis-box chit', description: ['Pip signed where he left the borrowed crank and when it should return.'] },
    { id: 'brass-crank', name: 'Brass crank', description: ['The complete brass crank is marked with the bandstand serial number.'] },
    { id: 'programme-bundle', name: 'Programme bundle', description: ['Band rosters and judging sheets were tied together with the same blue label.'] },
    { id: 'corrected-labels', name: 'Corrected blue labels', description: ['Mara has printed clear labels for the programme and judging bundles.'] },
    { id: 'bell-clapper', name: 'Bell clapper', description: ['The clapper was delivered with the misplaced flower-tent parcel.'] },
    { id: 'start-bell', name: 'Opening bell', description: ['The opening bell belongs at the front of the field, away from the brass instruments.'] },
  ],
  clues: [
    { id: 'baker-mark', placeId: 'bakehouse', name: 'Bakehouse token mark', text: ['The jammed token belongs to Pip’s numbered batch.'] },
    { id: 'wheel-gouge', placeId: 'repair-bench', name: 'Caster gouge', text: ['The wheel failed under sideways load from a top-heavy crate.'] },
    { id: 'crate-count', placeId: 'allotment', name: 'Raffle crate count', text: ['Three crates moved from the flour store, matching the extra load on the trolley.'] },
    { id: 'rescue-time', placeId: 'committee-hut', name: 'Rescue timeline', text: ['The trolley alarm came before Pip entered the tool store, so the tool run was a response.'] },
    { id: 'trolley-test', placeId: 'bicycle-shed', name: 'Trolley test result', text: ['The repaired trolley rolls straight with the prize cake and raffle labels aboard.'] },
    { id: 'mechanism-note', placeId: 'village-library', name: 'Bandstand mechanism note', text: ['A complete crank must be fitted before anyone tests the canopy.'] },
    { id: 'wrong-label', placeId: 'flower-tent', name: 'Mixed delivery label', text: ['The blue parcel label sent music paperwork to the flowers and the clapper to the pond path.'] },
    { id: 'complete-programme', placeId: 'marquee', name: 'Complete programme order', text: ['Judges and band now agree on the order: canopy, papers, clapper, bell.'] },
  ],
  steps: [
    {
      id: 'identify-tool-runner', placeId: 'bakehouse', family: 'compare-clues',
      prompt: 'Match the flour-covered token to the person who ran for a tool.',
      completion: 'The token identifies Pip. He left the bandstand with the crank, but he also left a clear request for help.',
      itemIds: ['flour-token'], clueIds: ['baker-mark'], gives: ['caster-pin'], factId: 'pip-took-crank',
      fact: 'Pip took the bandstand crank.',
    },
    {
      id: 'prove-caster-failure', placeId: 'repair-bench', family: 'compare-clues',
      prompt: 'Use the short pin to establish exactly how the trolley failed.',
      completion: 'The pin bent out of its mount while the trolley carried too much sideways weight.',
      itemIds: ['caster-pin'], clueIds: ['wheel-gouge'], gives: ['delivery-slip'], factId: 'caster-failed',
      fact: 'The cake trolley stopped because its short caster pin failed under sideways load.',
    },
    {
      id: 'trace-extra-load', placeId: 'allotment', family: 'compare-clues',
      prompt: 'Use the raffle delivery slip to account for the extra weight.',
      completion: 'The last three raffle crates were stacked on the cake trolley and shifted the wheel against the curb.',
      itemIds: ['delivery-slip'], clueIds: ['crate-count'], gives: ['clock-tag'], factId: 'raffle-load-caused-failure',
      fact: 'Three misrouted raffle crates overloaded the cake trolley and caused the caster failure.',
    },
    {
      id: 'fix-rescue-timeline', placeId: 'clock-kiosk', family: 'compare-clues',
      prompt: 'Use the clock tag to align the repair run with the trolley alarm.',
      completion: 'The stopped clock is not proof of theft. Pip collected the crank several minutes after the trolley alarm.',
      itemIds: ['clock-tag'], clueIds: ['rescue-time'], gives: ['witness-card'], factId: 'rescue-followed-alarm',
      fact: 'Pip collected the crank after the trolley alarm, disproving the theory that he planned the disruption.',
    },
    {
      id: 'confirm-emergency', placeId: 'tea-tent', family: 'read-clue',
      prompt: 'Use the helpers’ witness card to test the shared account.',
      completion: 'Nell, Etta and Pip agree on the same emergency: the trolley tipped while carrying the prize cake and three crates.',
      itemIds: ['witness-card'], gives: ['spare-axle'], factId: 'emergency-confirmed',
      fact: 'Three helpers independently confirmed the emergency that made Pip take the crank.',
    },
    {
      id: 'repair-trolley', placeId: 'bicycle-shed', family: 'help-character',
      prompt: 'Give Hettie the spare axle so the trolley can pass its final test.',
      completion: 'Hettie replaces the damaged axle. Nell tests the cake trolley and the load stays level.',
      itemIds: ['spare-axle'], clueIds: ['trolley-test'], gives: ['prop-chit'], factId: 'trolley-repaired',
      fact: 'The player and Hettie repaired and tested the cake trolley.',
    },
    {
      id: 'recover-crank', placeId: 'prop-shed', family: 'read-clue',
      prompt: 'Use the crisis-box chit to recover the borrowed crank.',
      completion: 'The chit opens the crisis box. The full crank is clean and still carries its serial mark.',
      itemIds: ['prop-chit'], gives: ['brass-crank'], factId: 'crank-recovered',
      fact: 'The player recovered the complete brass crank from the crisis box.',
    },
    {
      id: 'restore-canopy', placeId: 'bandstand', family: 'use-item',
      prompt: 'Fit the crank and restore the bandstand canopy.',
      completion: 'The serial mark matches. You fit the crank and raise the canopy to the safe stop described in the library note.',
      itemIds: ['brass-crank'], clueIds: ['mechanism-note'], gives: ['corrected-labels'], factId: 'stage-restored',
      fact: 'The player refitted the crank and safely restored the bandstand canopy.',
    },
    {
      id: 'sort-programme', placeId: 'score-table', family: 'compare-clues',
      prompt: 'Use the corrected labels to separate the programme from the judging sheets.',
      completion: 'You relabel the papers, return the bands’ roster and make the judging order readable.',
      itemIds: ['corrected-labels'], clueIds: ['wrong-label'], gives: ['programme-bundle'], factId: 'programme-sorted',
      fact: 'The player corrected the mixed labels and sorted the disrupted programme.',
    },
    {
      id: 'return-programme', placeId: 'marquee', family: 'use-item',
      prompt: 'Return the complete programme bundle to the judging marquee.',
      completion: 'The judges receive the right sheets and the band receives its order. No one is scheduled to play during the goose judging.',
      itemIds: ['programme-bundle'], gives: ['bell-clapper'], factId: 'programme-returned',
      fact: 'The player returned the complete programme to the judging marquee.',
    },
    {
      id: 'refit-clapper', placeId: 'bell-gallery', family: 'use-item',
      prompt: 'Refit the misplaced bell clapper.',
      completion: 'Ollie catches the strap, checks the swing and declares the clapper safer than the old committee minute book.',
      itemIds: ['bell-clapper'], clueIds: ['complete-programme'], gives: ['start-bell'], factId: 'clapper-restored',
      fact: 'The player refitted the misplaced bell clapper.',
    },
    {
      id: 'ring-start-bell', placeId: 'fete-field', family: 'use-item',
      prompt: 'Return the opening bell and restart the Jam-and-Jingles fete.',
      completion: 'You ring the opening bell. The canopy holds, the right programme reaches each tent and the cake trolley arrives level.',
      itemIds: ['start-bell'], factId: 'event-restarted',
      fact: 'The player returned the opening bell and explicitly restarted the Jam-and-Jingles fete.',
    },
  ],
};

function buildAdventure(spec: RunSpec): FixedAdventure {
  const stepIds = spec.steps.map(({ id }) => id);
  const plotId = spec.id;
  const endingId = `${spec.id}-ending`;
  const pack = {
    genre: 'cosy-mystery',
    startPlaceId: spec.places[0].id,
    places: spec.places,
    exits: spec.places.slice(0, -1).flatMap((place, index) => {
      const next = spec.places[index + 1];
      return [
        { id: `${place.id}-${next.id}`, fromPlaceId: place.id, toPlaceId: next.id, locked: false },
        { id: `${next.id}-${place.id}`, fromPlaceId: next.id, toPlaceId: place.id, locked: false },
      ];
    }),
    characters: spec.characters,
    items: spec.items,
    clues: spec.clues,
    puzzles: spec.steps.map(({ id, placeId, family, prompt, completion }) => ({
      id, placeId, family, prompt: [prompt], completion: [completion],
    })),
    optionalDiscoveries: [],
    plots: [{
      id: plotId,
      name: spec.name,
      introduction: [spec.introduction],
      lengths: {
        short: {
          placeIds: spec.length === 'short' ? spec.places.map(({ id }) => id) : [],
          requiredStepIds: spec.length === 'short' ? stepIds : [],
        },
        medium: {
          placeIds: spec.length === 'medium' ? spec.places.map(({ id }) => id) : [],
          requiredStepIds: spec.length === 'medium' ? stepIds : [],
        },
        long: {
          placeIds: spec.length === 'long' ? spec.places.map(({ id }) => id) : [],
          requiredStepIds: spec.length === 'long' ? stepIds : [],
        },
      },
      dependencies: Object.fromEntries(spec.steps.map(({ id }, index) =>
        [id, index === 0 ? [] : [spec.steps[index - 1].id]])),
      endingIds: [endingId],
    }],
    endings: [{ id: endingId, conditions: {}, text: [spec.ending] }],
    solution: {
      steps: spec.steps.map(({ id, placeId, itemIds, clueIds, gives }, index) => ({
        id,
        placeId,
        conditions: {
          itemsHeld: itemIds,
          ...(clueIds?.length ? { cluesRevealed: clueIds } : {}),
          ...(index ? { stepsDone: [spec.steps[index - 1].id] } : {}),
        },
        effects: (gives ?? []).map((itemId) => ({
          kind: 'give-item' as const,
          itemId,
        })),
      })),
      goal: {
        placeId: spec.places.at(-1)!.id,
        conditions: { stepsDone: stepIds },
      },
    },
  } as const;

  const world: AdventureWorld = {
    startPlaceId: pack.startPlaceId,
    places: pack.places.map(({ id }) => ({ id })),
    exits: pack.exits,
    items: pack.items.map(({ id, ...item }) =>
      'placeId' in item ? { id, placeId: item.placeId } : { id }),
    clues: pack.clues.map(({ id, ...clue }) =>
      'placeId' in clue ? { id, placeId: clue.placeId } : { id }),
    solution: pack.solution,
  };
  const plot = pack.plots[0];

  return {
    id: spec.id,
    shareWord: spec.shareWord,
    settings: {
      seed: 0,
      length: spec.length,
      genre: 'cosy-mystery',
      catalogueId: spec.id,
    },
    pack,
    world,
    plot,
    proof: {
      facts: spec.steps.map(({ factId, fact, id, entityRefs }) => ({
        id: factId,
        claim: fact,
        sourceStepId: id,
        ...(entityRefs ? { entityRefs } : {}),
      })),
      storyPurpose: {
        text: `Resolve the Jam-and-Jingles disruption and explain every part of the failed event set-up.`,
        factIds: spec.steps.map(({ factId }) => factId),
      },
      objective: {
        text: spec.objective,
        factIds: spec.steps.map(({ factId }) => factId),
      },
      ending: linkEndingProof(
        endingId,
        spec.endingProof,
        spec.steps.map(({ factId }) => factId),
      ),
    },
  };
}

/** Builds the complete short, medium and long disrupted-event Adventures. */
export function createDisruptedEventAdventures(): readonly FixedAdventure[] {
  return [shortRun, mediumRun, longRun].map(buildAdventure);
}
