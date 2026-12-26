import { linkEndingProof } from './adventure-proof';
import type { AdventureStoryFact, AuthoredAdventure } from './fixed-adventures';
import type { ContentPack } from './content/format';
import type { AdventureWorld } from './adventure-world';

/** Spoiler-safe information shown when a player chooses a story. */
export interface StoryCardMetadata {
  /** The authored story title. */
  readonly title: string;
  /** One or two sentences that invite play without exposing the case. */
  readonly description: string;
  /** The player-facing genre label. */
  readonly genre: 'Crime mystery';
  /** The qualitative length label, not a selectable duration. */
  readonly qualitativeLength: 'Brief' | 'Standard' | 'Immersive';
}

/** Two reachable evidence actions that independently support one key deduction. */
export interface StoryEvidenceRoute {
  /** The Story fact being supported. */
  readonly factId: string;
  /** The explicit player action that establishes the fact. */
  readonly sourceStepId: string;
  /** Another step that reaches the same conclusion through different evidence. */
  readonly corroboratingStepId: string;
}

/** One complete privately identified story and its player-facing metadata. */
export interface PrivateStory extends AuthoredAdventure {
  /** The stable ID used by internal saves and catalogue selection. */
  readonly id: `story-${string}`;
  /** Metadata safe to show before the player starts. */
  readonly metadata: StoryCardMetadata;
  /** Hidden authoring evidence proving each critical deduction is redundant. */
  readonly evidenceRoutes: readonly StoryEvidenceRoute[];
  /** Safe labels and feedback for player-facing conclusion choices. */
  readonly decisionChoices: readonly {
    readonly stepId: string;
    readonly label: string;
    readonly response: string;
  }[];
}

const pack = {
  genre: 'cosy-mystery',
  startPlaceId: 'reception',
  places: [
    {
      id: 'reception',
      name: 'Receiving room',
      description: [
        'Rain needles the tall windows. A dead station sign hangs above the desk, and everyone left inside watches the dark control-room corridor. ',
        'You are the investigator Elias Rook asked for before the night went wrong.',
      ],
      details: [{
        id: 'night-desk',
        name: 'Night desk',
        aliases: ['desk'],
        description: 'A log book has been pulled open at tonight’s handover. The ink is still damp.',
      }],
    },
    {
      id: 'control-room',
      name: 'Control room',
      description: ['The silent console is lit by one amber lamp. A magnetic tape turns with no one behind the microphone.'],
      descriptionVariants: [{
        conditions: { cluesRevealed: ['playback-marker'] },
        text: ['The amber lamp now feels accusatory. The console is not live; it is a machine repeating a careful delay.'],
      }],
      details: [{
        id: 'console-clock',
        name: 'Console clock',
        aliases: ['clock'],
        description: 'The clock above the meters stopped at 21:11. The transmission log continued for another nine minutes.',
      }],
    },
    {
      id: 'tape-archive',
      name: 'Tape archive',
      description: ['Metal shelves fill the soundproof room. One gap interrupts the numbered master tapes.'],
      descriptionVariants: [{
        conditions: { cluesRevealed: ['voice-print'] },
        text: ['The empty shelf and the listening machine no longer read as untidiness. Someone wanted one voice preserved and another silenced.'],
      }],
      details: [{
        id: 'listening-machine',
        name: 'Listening machine',
        aliases: ['machine'],
        description: 'A reel marked for checking waits beside a handwritten note about the last recorded voice.',
      }],
    },
    {
      id: 'station-office',
      name: 'Station office',
      description: ['A locked filing drawer stands open. Rainwater darkens an unposted accounts sheet on the desk.'],
      descriptionVariants: [{
        conditions: { cluesRevealed: ['forged-payments'] },
        text: ['The open drawer now looks less like a burglary and more like a warning that arrived too late.'],
      }],
    },
    {
      id: 'staff-room',
      name: 'Staff room',
      description: ['Cold mugs and a half-packed bag occupy the table. A green work coat hangs beside the door.'],
      details: [{
        id: 'green-coat',
        name: 'Green work coat',
        aliases: ['coat', 'work coat'],
        description: 'The right cuff is rough with a narrow frayed tear. The lining carries the smell of wet stone.',
      }],
    },
    {
      id: 'transmitter-walk',
      name: 'Transmitter walk',
      description: ['The cliff path is slick under the mast lights. A snapped railing points towards the black water below.'],
      descriptionVariants: [{
        conditions: { cluesRevealed: ['route-evidence'] },
        text: ['The route from the station is clear now. The damage at the rail was not the end of a chase; it was the setting for one.'],
      }],
      details: [{
        id: 'broken-rail',
        name: 'Broken railing',
        aliases: ['railing', 'rail'],
        description: 'Fresh tool marks score the metal. A shallow shoe scrape runs back towards the service door.',
      }],
    },
    {
      id: 'interview-room',
      name: 'Interview room',
      description: ['A plain table faces five empty chairs. Every answer from the station has led here.'],
      descriptionVariants: [
        {
          conditions: { stepsDone: ['hear-nia-first'] },
          text: ['Nia’s account is on record beside the evidence. The plain table now feels like a place for her answer to be tested, not assumed.'],
        },
        {
          conditions: { stepsDone: ['keep-nia-records-first'] },
          text: ['The station records have kept the questions in order. At the plain table, every account will have to fit them.'],
        },
        {
          conditions: { stepsDone: ['link-voice', 'verify-access', 'confirm-timeline'] },
          text: ['The interviews are no longer separate stories. A single account is strong enough to answer every central question.'],
        },
      ],
    },
  ],
  exits: [
    { id: 'reception-control', fromPlaceId: 'reception', toPlaceId: 'control-room', locked: false },
    { id: 'control-reception', fromPlaceId: 'control-room', toPlaceId: 'reception', locked: false },
    { id: 'reception-archive', fromPlaceId: 'reception', toPlaceId: 'tape-archive', locked: false },
    { id: 'archive-reception', fromPlaceId: 'tape-archive', toPlaceId: 'reception', locked: false },
    { id: 'reception-office', fromPlaceId: 'reception', toPlaceId: 'station-office', locked: false },
    { id: 'office-reception', fromPlaceId: 'station-office', toPlaceId: 'reception', locked: false },
    { id: 'control-staff', fromPlaceId: 'control-room', toPlaceId: 'staff-room', locked: false },
    { id: 'staff-control', fromPlaceId: 'staff-room', toPlaceId: 'control-room', locked: false },
    { id: 'staff-walk', fromPlaceId: 'staff-room', toPlaceId: 'transmitter-walk', locked: false },
    { id: 'walk-staff', fromPlaceId: 'transmitter-walk', toPlaceId: 'staff-room', locked: false },
    { id: 'office-interview', fromPlaceId: 'station-office', toPlaceId: 'interview-room', locked: false },
    { id: 'interview-office', fromPlaceId: 'interview-room', toPlaceId: 'station-office', locked: false },
    { id: 'walk-interview', fromPlaceId: 'transmitter-walk', toPlaceId: 'interview-room', locked: false },
    { id: 'interview-walk', fromPlaceId: 'interview-room', toPlaceId: 'transmitter-walk', locked: false },
  ],
  characters: [
    {
      id: 'nia-bell',
      name: 'Nia Bell',
      aliases: ['nia', 'producer', 'the producer'],
      placeId: 'control-room',
      description: ['The producer stands beside the console with both hands wrapped around a cold mug.'],
      motive: ['Nia keeps returning to one point: Elias trusted her with the station.'],
      conversations: [
        {
          id: 'nia-hand-over',
          label: 'Tonight’s handover',
          aliases: ['handover', 'the handover'],
          response: ['“We were live,” Nia says. “I stayed at the desk until the last song finished.”'],
          responseVariants: [{
            conditions: { cluesRevealed: ['playback-marker'] },
            text: ['Nia looks at the log, then at the empty desk. “Live is a loose word in radio.”'],
          }],
        },
        {
          id: 'nia-wrong-theory',
          label: 'Challenge the money explanation',
          aliases: ['the money', 'money explanation', 'accounts theory'],
          response: ['The accounts worry her, but anger about money does not by itself explain the scene. Look for where the records meet the final transmission.'],
        },
        {
          id: 'nia-heard-first',
          label: 'Hear Nia’s account first',
          aliases: ['hear Nia first', 'Nia account'],
          choiceStepId: 'hear-nia-first',
          response: ['“You can check every word against the records,” Nia says. “I will give you the full sequence now, while it is still fresh.”'],
        },
        {
          id: 'nia-records-first',
          label: 'Check the station records first',
          aliases: ['records first', 'check Nia against records'],
          choiceStepId: 'keep-nia-records-first',
          response: ['“Then start with the handover log,” Nia says. “I do not want my version standing where the station’s records should be.”'],
        },
      ],
      testimony: [
        {
          sourceStepId: 'hear-nia-first',
          summary: ['Nia asked for her account to be recorded while the station evidence was checked against it.'],
        },
        {
          sourceStepId: 'keep-nia-records-first',
          summary: ['Nia asked for the station records to be checked before her account shaped the investigation.'],
        },
      ],
    },
    {
      id: 'ivo-hart',
      name: 'Ivo Hart',
      aliases: ['ivo', 'engineer', 'the engineer'],
      placeId: 'transmitter-walk',
      description: ['The station engineer studies the broken rail without touching it.'],
      motive: ['Ivo admits he ignored a repair warning, but insists he never altered the path that night.'],
      conversations: [
        {
          id: 'ivo-rail',
          label: 'The broken railing',
          aliases: ['rail', 'railing'],
          response: ['“That did not fail by weather,” Ivo says. “Someone worked at the bolts.”'],
          responseVariants: [{
            conditions: { stepsDone: ['verify-access'] },
            text: ['“The service key reaches this section,” Ivo says. “Only the person who collected it could do this without being seen.”'],
          }],
        },
      ],
    },
    {
      id: 'mara-fen',
      name: 'Mara Fen',
      aliases: ['mara', 'journalist', 'the journalist'],
      placeId: 'tape-archive',
      description: ['A visiting journalist keeps a notebook closed on her knee.'],
      motive: ['Mara says Elias invited her to witness an announcement, then changed the subject when she arrived.'],
      conversations: [
        {
          id: 'mara-threat',
          label: 'The planned announcement',
          aliases: ['announcement', 'interview'],
          response: ['“He had a recording ready,” Mara says. “Not a story about the station. A story about someone on it.”'],
          responseVariants: [
            {
              conditions: { stepsDone: ['hear-nia-first'] },
              text: ['“You have heard Nia’s account,” Mara says. “Now set it beside the recording Elias kept for the solicitor. He was ready to name one person on the station.”'],
            },
            {
              conditions: { stepsDone: ['keep-nia-records-first'] },
              text: ['“Keep the order intact,” Mara says. “Elias’s recording and the station records should be tested together before anyone’s account sets the conclusion.”'],
            },
          ],
        },
        {
          id: 'mara-wrong-accusation',
          label: 'Test whether Mara was responsible',
          aliases: ['accuse mara', 'mara theory'],
          response: ['Mara has a concealed reason for being here, but concealment is not the same as a place, a method and a false alibi. Her statement needs testing against the tapes.'],
        },
      ],
    },
    {
      id: 'owen-reed',
      name: 'Owen Reed',
      aliases: ['owen', 'accountant', 'the accountant'],
      placeId: 'station-office',
      description: ['The station accountant stands over the opened filing drawer.'],
      motive: ['Owen says the missing money was a clerical mess, but his explanation keeps changing.'],
      conversations: [
        {
          id: 'owen-accounts',
          label: 'The missing money',
          aliases: ['money', 'accounts'],
          response: ['“I moved the figures,” Owen says. “I was told the station needed time.”'],
          responseVariants: [{
            conditions: { cluesRevealed: ['forged-payments'] },
            text: ['“Nia approved the form,” Owen finally says. “Elias found the original on the desk this afternoon.”'],
          }],
        },
        {
          id: 'owen-nia-voice',
          label: 'Let Nia hear the complete case',
          aliases: ['hear the complete case', 'give Nia a final voice'],
          choiceStepId: 'give-nia-final-voice',
          response: ['“Put the full account in front of her,” Owen says. “She should hear every proved part and answer it without the gaps being filled in for her.”'],
        },
        {
          id: 'owen-final-formal',
          label: 'Keep the final account formal',
          aliases: ['formal account', 'keep the case formal'],
          choiceStepId: 'keep-final-account-formal',
          response: ['“Give Nia the written account and let the record speak,” Owen says. “That keeps the conclusion clear without making a spectacle of it.”'],
        },
      ],
    },
    {
      id: 'edie-moss',
      name: 'Edie Moss',
      aliases: ['edie', 'caretaker', 'the caretaker'],
      placeId: 'staff-room',
      description: ['The caretaker dries a pair of work shoes beside the heater.'],
      motive: ['Edie remembers every door that opened before the rain began.'],
      conversations: [
        {
          id: 'edie-key',
          label: 'The service key',
          aliases: ['service key', 'key'],
          response: ['“I signed the service key out to the producer after eight,” Edie says. “She said the mast needed a check.”'],
          responseVariants: [{
            conditions: { cluesRevealed: ['route-evidence'] },
            text: ['Edie places the log and key tag together. “That was not a routine check. It was the only way back to the walk unseen.”'],
          }],
        },
      ],
    },
  ],
  items: [
    { id: 'transmission-log', placeId: 'control-room', name: 'Transmission log', description: ['A timed list of tonight’s live and recorded feeds.'] },
    { id: 'voice-note', placeId: 'tape-archive', name: 'Recorded voice note', description: ['A private tape Elias prepared for the solicitor.'], reading: ['Elias names the person he expects to confront and explains the announcement he planned after the broadcast.'] },
    { id: 'royalty-sheet', placeId: 'station-office', name: 'Royalty sheet', description: ['An amended statement with one approval line cut and pasted.'] },
    { id: 'service-key-tag', placeId: 'staff-room', name: 'Service key tag', description: ['A numbered tag signed out from the night desk.'] },
    { id: 'green-thread', placeId: 'transmitter-walk', name: 'Green thread', description: ['A short green fibre caught in the fresh tool mark.'] },
    { id: 'evidence-notebook', name: 'Evidence notebook', description: ['A ruled notebook for comparing independent records without altering the originals.'] },
  ],
  clues: [
    { id: 'playback-marker', name: 'Playback source', text: ['The “live” final speech came from an earlier recording.'], discoveryText: ['The console log marks the final speech as playback, not live.'] },
    { id: 'time-before-broadcast', name: 'The lost minutes', text: ['Elias was gone before the final speech went to air.'], discoveryText: ['His watch stopped nine minutes before the broadcast record claims he was speaking live.'] },
    { id: 'forged-payments', name: 'The altered accounts', text: ['The station’s payment trail had been changed to hide diverted rights money.'], discoveryText: ['The amended sheet and the original show where the money was redirected.'] },
    { id: 'route-evidence', name: 'The service route', text: ['Someone with the service key reached the transmitter walk unseen.'], discoveryText: ['The key tag places the service route in the hands of one person during the missing interval.'] },
    { id: 'fabric-link', name: 'A torn green cuff', text: ['The thread at the rail came from the green work coat used that night.'], discoveryText: ['The torn fibre and coat record point to the same issued coat.'] },
    { id: 'voice-print', name: 'The final recording', text: ['Elias recorded a warning before the broadcast and named the person he feared.'], discoveryText: ['The voice note preserves what Elias expected to confront after the show.'] },
    { id: 'console-check', name: 'The second console trail', text: ['The machine independently confirms that the final speech was prerecorded.'] },
    { id: 'clock-check', name: 'The clock discrepancy', text: ['The stopped console clock agrees with the watch and contradicts the live claim.'] },
    { id: 'accounts-check', name: 'The approval discrepancy', text: ['The clean approval copy proves the amendment was deliberate.'] },
    { id: 'key-check', name: 'The signed key route', text: ['Edie’s log independently records who could reach the walk.'] },
    { id: 'cloth-check', name: 'The issued coat match', text: ['Tonight’s coat photograph independently matches the torn fibre.'] },
    { id: 'slate-check', name: 'The rehearsal slate', text: ['The tape was prepared before Elias went to the transmitter walk.'] },
    { id: 'weak-suspect', name: 'A weak accusation', text: ['Accusing the journalist leaves the place, method and false alibi unexplained. Keep investigating.'] },
    { id: 'incomplete-account', name: 'An incomplete account', text: ['Knowing why the death happened is not yet proof of who caused it or how the scene was arranged. Keep investigating.'] },
    { id: 'broken-watch-record', placeId: 'transmitter-walk', name: 'Broken watch', text: ['Elias’s watch stopped at 21:11. Rain has not altered the hands.'] },
    { id: 'original-approval-record', placeId: 'station-office', name: 'Original approval copy', text: ['The clean original approval is hidden beneath the in-tray.'] },
    { id: 'issued-coat-record', placeId: 'staff-room', name: 'Issued work coat', text: ['A green station coat has a narrow fray in the right cuff.'] },
    { id: 'coat-label-record', placeId: 'staff-room', name: 'Coat label', text: ['The stitched coat label names Nia Bell.'] },
    { id: 'clock-photo-record', placeId: 'transmitter-walk', name: 'Mast clock photograph', text: ['A security photograph fixes the mast clock during the missing interval.'] },
    { id: 'rights-docket-record', placeId: 'station-office', name: 'Rights docket record', text: ['A separate payment docket names the approved rights account.'] },
    { id: 'door-sensor-record', placeId: 'transmitter-walk', name: 'Door sensor record', text: ['The service gate sensor records the route opened during the missing interval.'] },
    { id: 'laundry-fibre-record', placeId: 'staff-room', name: 'Laundry fibre', text: ['A matching green fibre remained in the machine after the issued coat was cleaned.'] },
    { id: 'console-printout-record', placeId: 'control-room', name: 'Console printout', text: ['A machine-source strip independently marks the final speech as recorded.'] },
    { id: 'rebroadcast-slip-record', placeId: 'control-room', name: 'Rebroadcast slip', text: ['A second timestamp record fixes when the final speech was sent.'] },
    { id: 'bank-advice-record', placeId: 'station-office', name: 'Bank advice', text: ['A bank notice names the account that received the diverted payment.'] },
    { id: 'duty-log-record', placeId: 'reception', name: 'Duty log', text: ['The signed station rota records who carried the service kit.'] },
    { id: 'locker-photo-record', placeId: 'staff-room', name: 'Locker photograph', text: ['A photograph shows the issued green coat in Nia Bell’s locker before the shift.'] },
    { id: 'solicitor-letter-record', placeId: 'tape-archive', name: 'Solicitor’s letter', text: ['A sealed letter records the person Elias planned to name and why.'] },
  ],
  puzzles: [
    { id: 'check-playback', placeId: 'control-room', family: 'read-clue', prompt: ['Check the transmission log.'], completion: ['The source column tells a different story from the voice on air.'] },
    { id: 'confirm-timeline', placeId: 'control-room', family: 'compare-clues', prompt: ['Compare the stopped watch with the transmission record.'], completion: ['The two records leave a gap no live explanation can fill.'] },
    { id: 'prove-forgery', placeId: 'station-office', family: 'compare-clues', prompt: ['Compare the amended accounts with the original.'], completion: ['The copied approval does not match the payment that changed.'] },
    { id: 'verify-access', placeId: 'staff-room', family: 'use-item', prompt: ['Check who used the service key.'], completion: ['The signed tag links the unobserved route to a named member of staff.'] },
    { id: 'match-fabric', placeId: 'staff-room', family: 'compare-clues', prompt: ['Compare the fibre from the rail with the issued coat record.'], completion: ['The common green weave is visible even without specialist equipment.'] },
    { id: 'link-voice', placeId: 'tape-archive', family: 'read-clue', prompt: ['Listen to Elias’s voice note.'], completion: ['His warning gives the missing reason for the confrontation.'] },
    { id: 'present-complete-case', placeId: 'interview-room', family: 'help-character', prompt: ['Present a complete explanation.'], completion: ['Every fact now belongs to one account, and the station has its answer.'] },
    { id: 'confirm-console', placeId: 'control-room', family: 'read-clue', prompt: ['Check the separate console printout.'], completion: ['The machine-source strip independently confirms the playback finding.'] },
    { id: 'confirm-clock', placeId: 'control-room', family: 'compare-clues', prompt: ['Compare the mast photograph with the rebroadcast slip.'], completion: ['The two independent records expose the same missing interval.'] },
    { id: 'confirm-accounts', placeId: 'station-office', family: 'compare-clues', prompt: ['Compare the bank advice with the rights docket.'], completion: ['The independent records expose the same deliberate redirection.'] },
    { id: 'confirm-key', placeId: 'staff-room', family: 'compare-clues', prompt: ['Compare the door sensor card with the duty log.'], completion: ['The two independent records identify the service route and its user.'] },
    { id: 'confirm-coat', placeId: 'staff-room', family: 'compare-clues', prompt: ['Compare the locker photograph with the laundry tag.'], completion: ['The independent records identify the issued coat and its wearer.'] },
    { id: 'confirm-slate', placeId: 'tape-archive', family: 'read-clue', prompt: ['Read the solicitor’s letter.'], completion: ['The independent letter confirms who Elias expected to name and why.'] },
  ],
  optionalDiscoveries: [
    {
      id: 'read-oversight-note',
      placeId: 'reception',
      family: 'read-clue',
      choice: 'discovery',
      prompt: ['Read the night-desk handover.'],
      completion: ['The handover shows how ordinary procedures kept the five suspects in one place.'],
    },
  ],
  plots: [{
    id: 'last-broadcast',
    name: 'The Last Broadcast',
    introduction: [
      'Elias Rook is dead below the station mast. Nine minutes after the station log says he fell, his voice went out in what everyone was told was a live broadcast. ',
      'You were hired to investigate missing station funds. Now you must find out who turned a routine night into a carefully timed murder.',
    ],
    lengths: {
      short: { placeIds: ['reception', 'control-room', 'tape-archive', 'station-office', 'staff-room', 'transmitter-walk', 'interview-room'], requiredStepIds: ['check-playback', 'confirm-timeline', 'prove-forgery', 'verify-access', 'match-fabric', 'link-voice', 'present-complete-case'] },
      medium: { placeIds: ['reception', 'control-room', 'tape-archive', 'station-office', 'staff-room', 'transmitter-walk', 'interview-room'], requiredStepIds: ['check-playback', 'confirm-timeline', 'prove-forgery', 'verify-access', 'match-fabric', 'link-voice', 'present-complete-case'] },
      long: { placeIds: ['reception', 'control-room', 'tape-archive', 'station-office', 'staff-room', 'transmitter-walk', 'interview-room'], requiredStepIds: ['check-playback', 'confirm-timeline', 'prove-forgery', 'verify-access', 'match-fabric', 'link-voice', 'present-complete-case'] },
    },
    dependencies: {
      'check-playback': [],
      'confirm-timeline': ['check-playback'],
      'prove-forgery': [],
      'verify-access': [],
      'match-fabric': [],
      'link-voice': ['prove-forgery'],
      'present-complete-case': ['confirm-timeline', 'prove-forgery', 'verify-access', 'match-fabric', 'link-voice'],
    },
    endingIds: ['case-closed', 'case-closed-heard', 'case-closed-formal'],
  }],
  endings: [
    {
      id: 'case-closed',
      text: [
        'Elias Rook died before the final speech went to air. The transmission was a recording prepared to keep him apparently alive.',
        ' The missing payments gave the producer a motive, and Elias’s warning explained what he intended to expose.',
        ' The signed service route and the torn green work coat put Nia Bell on the walk while the broadcast gave her cover.',
        ' The complete record proves that Nia Bell killed Elias, then used the station itself to create the false live alibi.',
      ],
      conditions: {
        stepsDone: ['present-complete-case'],
        oneOfStepsDone: [
          ['check-playback', 'confirm-console'],
          ['confirm-timeline', 'confirm-clock'],
          ['prove-forgery', 'confirm-accounts'],
          ['verify-access', 'confirm-key'],
          ['match-fabric', 'confirm-coat'],
          ['link-voice', 'confirm-slate'],
        ],
      },
    },
    {
      id: 'case-closed-heard',
      text: [
        'Elias Rook died before the final speech went to air. The transmission was a recording prepared to keep him apparently alive.',
        ' The missing payments gave the producer a motive, and Elias’s warning explained what he intended to expose.',
        ' The signed service route and the torn green work coat put Nia Bell on the walk while the broadcast gave her cover.',
        ' The complete record proves that Nia Bell killed Elias, then used the station itself to create the false live alibi.',
        ' Nia hears the complete account and is given a clear chance to answer it before the case closes.',
      ],
      conditions: {
        stepsDone: ['present-complete-case', 'give-nia-final-voice'],
        oneOfStepsDone: [
          ['check-playback', 'confirm-console'],
          ['confirm-timeline', 'confirm-clock'],
          ['prove-forgery', 'confirm-accounts'],
          ['verify-access', 'confirm-key'],
          ['match-fabric', 'confirm-coat'],
          ['link-voice', 'confirm-slate'],
        ],
      },
    },
    {
      id: 'case-closed-formal',
      text: [
        'Elias Rook died before the final speech went to air. The transmission was a recording prepared to keep him apparently alive.',
        ' The missing payments gave the producer a motive, and Elias’s warning explained what he intended to expose.',
        ' The signed service route and the torn green work coat put Nia Bell on the walk while the broadcast gave her cover.',
        ' The complete record proves that Nia Bell killed Elias, then used the station itself to create the false live alibi.',
        ' Nia receives the complete account in writing, and the formal record closes the case without a public performance.',
      ],
      conditions: {
        stepsDone: ['present-complete-case', 'keep-final-account-formal'],
        oneOfStepsDone: [
          ['check-playback', 'confirm-console'],
          ['confirm-timeline', 'confirm-clock'],
          ['prove-forgery', 'confirm-accounts'],
          ['verify-access', 'confirm-key'],
          ['match-fabric', 'confirm-coat'],
          ['link-voice', 'confirm-slate'],
        ],
      },
    },
  ],
  solution: {
    steps: [
      { id: 'issue-evidence-notebook', placeId: 'reception', conditions: {}, effects: [{ kind: 'give-item', itemId: 'evidence-notebook' }] },
      { id: 'check-playback', placeId: 'control-room', conditions: { itemsHeld: ['transmission-log'] }, effects: [{ kind: 'reveal-clue', clueId: 'playback-marker' }] },
      { id: 'confirm-timeline', placeId: 'control-room', conditions: { itemsHeld: ['transmission-log'], cluesRevealed: ['broken-watch-record'], stepsDone: ['check-playback'] }, effects: [{ kind: 'reveal-clue', clueId: 'time-before-broadcast' }] },
      { id: 'prove-forgery', placeId: 'station-office', conditions: { itemsHeld: ['royalty-sheet'], cluesRevealed: ['original-approval-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'forged-payments' }] },
      { id: 'verify-access', placeId: 'staff-room', conditions: { itemsHeld: ['service-key-tag'] }, effects: [{ kind: 'reveal-clue', clueId: 'route-evidence' }] },
      { id: 'match-fabric', placeId: 'staff-room', conditions: { itemsHeld: ['green-thread'], cluesRevealed: ['issued-coat-record', 'coat-label-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'fabric-link' }] },
      { id: 'link-voice', placeId: 'tape-archive', conditions: { itemsHeld: ['voice-note'], stepsDone: ['prove-forgery'] }, effects: [{ kind: 'reveal-clue', clueId: 'voice-print' }] },
      { id: 'present-complete-case', placeId: 'interview-room', conditions: { oneOfStepsDone: [
        ['check-playback', 'confirm-console'],
        ['confirm-timeline', 'confirm-clock'],
        ['prove-forgery', 'confirm-accounts'],
        ['verify-access', 'confirm-key'],
        ['match-fabric', 'confirm-coat'],
        ['link-voice', 'confirm-slate'],
      ] }, effects: [{ kind: 'end-adventure', endingId: 'case-closed' }] },
      { id: 'confirm-console', placeId: 'control-room', conditions: { itemsHeld: ['evidence-notebook'], cluesRevealed: ['console-printout-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'console-check' }] },
      { id: 'confirm-clock', placeId: 'control-room', conditions: { itemsHeld: ['evidence-notebook'], cluesRevealed: ['rebroadcast-slip-record', 'clock-photo-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'clock-check' }] },
      { id: 'confirm-accounts', placeId: 'station-office', conditions: { itemsHeld: ['evidence-notebook'], cluesRevealed: ['bank-advice-record', 'rights-docket-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'accounts-check' }] },
      { id: 'confirm-key', placeId: 'staff-room', conditions: { itemsHeld: ['evidence-notebook'], cluesRevealed: ['duty-log-record', 'door-sensor-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'key-check' }] },
      { id: 'confirm-coat', placeId: 'staff-room', conditions: { itemsHeld: ['evidence-notebook'], cluesRevealed: ['locker-photo-record', 'laundry-fibre-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'cloth-check' }] },
      { id: 'confirm-slate', placeId: 'tape-archive', conditions: { itemsHeld: ['evidence-notebook'], cluesRevealed: ['solicitor-letter-record'] }, effects: [{ kind: 'reveal-clue', clueId: 'slate-check' }] },
      { id: 'hear-nia-first', placeId: 'control-room', conditions: {}, effects: [], choiceId: 'nia-approach' },
      { id: 'keep-nia-records-first', placeId: 'control-room', conditions: {}, effects: [], choiceId: 'nia-approach' },
      { id: 'give-nia-final-voice', placeId: 'station-office', conditions: {}, effects: [], choiceId: 'nia-treatment' },
      { id: 'keep-final-account-formal', placeId: 'station-office', conditions: {}, effects: [], choiceId: 'nia-treatment' },
      { id: 'accuse-wrong-person', placeId: 'interview-room', conditions: {}, effects: [{ kind: 'reveal-clue', clueId: 'weak-suspect' }], choiceId: 'suspect-conclusion' },
      { id: 'defer-suspect-conclusion', placeId: 'interview-room', conditions: {}, effects: [], choiceId: 'suspect-conclusion' },
      { id: 'present-incomplete-account', placeId: 'interview-room', conditions: {}, effects: [{ kind: 'reveal-clue', clueId: 'incomplete-account' }], choiceId: 'case-conclusion' },
      { id: 'defer-case-conclusion', placeId: 'interview-room', conditions: {}, effects: [], choiceId: 'case-conclusion' },
    ],
    goal: {
      placeId: 'interview-room',
      conditions: {
        stepsDone: ['present-complete-case'],
        oneOfStepsDone: [
          ['check-playback', 'confirm-console'],
          ['confirm-timeline', 'confirm-clock'],
          ['prove-forgery', 'confirm-accounts'],
          ['verify-access', 'confirm-key'],
          ['match-fabric', 'confirm-coat'],
          ['link-voice', 'confirm-slate'],
        ],
      },
    },
  },
} as const satisfies ContentPack;

const facts = [
  {
    id: 'broadcast-was-recorded',
    question: 'Was the final broadcast really live?',
    claim: 'The final speech was a recording, not a live broadcast.',
    sourceStepId: 'check-playback',
    alternateStepIds: ['confirm-console'],
    entityRefs: [{ kind: 'item', id: 'transmission-log' }],
  },
  {
    id: 'death-preceded-broadcast',
    question: 'When did Elias die?',
    claim: 'Elias died before the final speech went to air.',
    sourceStepId: 'confirm-timeline',
    alternateStepIds: ['confirm-clock'],
    entityRefs: [{ kind: 'clue', id: 'broken-watch-record' }],
  },
  {
    id: 'money-was-diverted',
    question: 'Why was Elias going to challenge someone at the station?',
    claim: 'The station’s rights payments had been deliberately redirected.',
    sourceStepId: 'prove-forgery',
    alternateStepIds: ['confirm-accounts'],
    entityRefs: [{ kind: 'item', id: 'royalty-sheet' }, { kind: 'clue', id: 'original-approval-record' }],
  },
  {
    id: 'culprit-had-unseen-route',
    question: 'How could someone reach the walk without being seen?',
    claim: 'The signed service key gave the producer an unobserved route to the walk.',
    sourceStepId: 'verify-access',
    alternateStepIds: ['confirm-key'],
    entityRefs: [{ kind: 'item', id: 'service-key-tag' }, { kind: 'character', id: 'nia-bell' }],
  },
  {
    id: 'culprit-touched-rail',
    question: 'Who was at the damaged rail?',
    claim: 'The torn fibre and coat label put Nia Bell at the damaged rail.',
    sourceStepId: 'match-fabric',
    alternateStepIds: ['confirm-coat'],
    entityRefs: [
      { kind: 'item', id: 'green-thread' },
      { kind: 'clue', id: 'issued-coat-record' },
      { kind: 'clue', id: 'coat-label-record' },
      { kind: 'character', id: 'nia-bell' },
    ],
  },
  {
    id: 'victim-named-threat',
    question: 'Why did Elias ask for the final confrontation?',
    claim: 'Elias’s recorded warning named the person he feared and the announcement he planned.',
    sourceStepId: 'link-voice',
    alternateStepIds: ['confirm-slate'],
    entityRefs: [{ kind: 'item', id: 'voice-note' }, { kind: 'character', id: 'nia-bell' }],
  },
] as const satisfies readonly AdventureStoryFact[];

const factIds = facts.map(({ id }) => id);
const endingParts = pack.endings[0].text;
const world: AdventureWorld = {
  startPlaceId: pack.startPlaceId,
  places: pack.places,
  exits: pack.exits,
  items: pack.items,
  clues: pack.clues,
  solution: {
    ...pack.solution,
    endings: [{ id: 'case-closed', outcome: 'win' }],
  },
};

/** The first private crime mystery, including spoiler-bearing proof and routes. */
export const privateCrimeMystery: PrivateStory = {
  id: 'story-the-last-broadcast',
  metadata: {
    title: 'The Last Broadcast',
    description: 'A remote station has gone quiet after a final, impossible transmission. Step inside, question those who heard it, and work out what happened before the truth is lost.',
    genre: 'Crime mystery',
    qualitativeLength: 'Standard',
  },
  pack,
  world,
  plot: pack.plots[0],
  proof: {
    facts,
    consequenceFacts: [
      {
        id: 'nia-hears-account',
        claim: 'Nia hears the complete account and is given a clear chance to answer it before the case closes.',
        sourceStepId: 'give-nia-final-voice',
        entityRefs: [{ kind: 'character', id: 'nia-bell' }],
      },
      {
        id: 'nia-formal-account',
        claim: 'Nia receives the complete account in writing, and the formal record closes the case without a public performance.',
        sourceStepId: 'keep-final-account-formal',
        entityRefs: [{ kind: 'character', id: 'nia-bell' }],
      },
    ],
    storyPurpose: {
      text: 'Find out how Elias died, who caused it and why the final broadcast was false.',
      factIds,
    },
    objective: {
      text: 'Prove the timeline, method, access and motive, then present a complete account of Elias’s death.',
      factIds,
    },
    ending: linkEndingProof('case-closed', [
      { prose: endingParts[0], factIds: ['broadcast-was-recorded', 'death-preceded-broadcast'] },
      { prose: endingParts[1], factIds: ['money-was-diverted', 'victim-named-threat'] },
      { prose: endingParts[2], factIds: ['culprit-had-unseen-route', 'culprit-touched-rail'] },
      { prose: endingParts[3], factIds: [...factIds] },
    ]),
    endingVariants: [
      linkEndingProof('case-closed-heard', [
        { prose: pack.endings[1].text[0], factIds: ['broadcast-was-recorded', 'death-preceded-broadcast'] },
        { prose: pack.endings[1].text[1], factIds: ['money-was-diverted', 'victim-named-threat'] },
        { prose: pack.endings[1].text[2], factIds: ['culprit-had-unseen-route', 'culprit-touched-rail'] },
        { prose: pack.endings[1].text[3], factIds: [...factIds] },
        { prose: pack.endings[1].text[4], factIds: ['nia-hears-account'] },
      ]),
      linkEndingProof('case-closed-formal', [
        { prose: pack.endings[2].text[0], factIds: ['broadcast-was-recorded', 'death-preceded-broadcast'] },
        { prose: pack.endings[2].text[1], factIds: ['money-was-diverted', 'victim-named-threat'] },
        { prose: pack.endings[2].text[2], factIds: ['culprit-had-unseen-route', 'culprit-touched-rail'] },
        { prose: pack.endings[2].text[3], factIds: [...factIds] },
        { prose: pack.endings[2].text[4], factIds: ['nia-formal-account'] },
      ]),
    ],
  },
  evidenceRoutes: [
    { factId: 'broadcast-was-recorded', sourceStepId: 'check-playback', corroboratingStepId: 'confirm-console' },
    { factId: 'death-preceded-broadcast', sourceStepId: 'confirm-timeline', corroboratingStepId: 'confirm-clock' },
    { factId: 'money-was-diverted', sourceStepId: 'prove-forgery', corroboratingStepId: 'confirm-accounts' },
    { factId: 'culprit-had-unseen-route', sourceStepId: 'verify-access', corroboratingStepId: 'confirm-key' },
    { factId: 'culprit-touched-rail', sourceStepId: 'match-fabric', corroboratingStepId: 'confirm-coat' },
    { factId: 'victim-named-threat', sourceStepId: 'link-voice', corroboratingStepId: 'confirm-slate' },
  ],
  decisionChoices: [
    { stepId: 'accuse-wrong-person', label: 'Accuse the journalist', response: 'The accusation explains neither the method nor the false live alibi. Keep investigating.' },
    { stepId: 'defer-suspect-conclusion', label: 'Keep investigating the suspect', response: 'You leave the accusation unsettled and keep looking.' },
    { stepId: 'present-incomplete-account', label: 'Present an incomplete account', response: 'The account lacks the responsible person and their proven access. Keep investigating.' },
    { stepId: 'defer-case-conclusion', label: 'Keep building the account', response: 'You keep the explanation open while you gather proof.' },
    { stepId: 'present-complete-case', label: 'Present the complete case', response: 'You bring the evidence together as one complete account.' },
  ],
};
