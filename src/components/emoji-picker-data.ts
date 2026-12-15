// Built-in offline emoji catalog, Sigrid semantic icon-set builder, Fitzpatrick skin-tone helpers, and optional
// emojibase-data normalizer for `EmojiPicker`.
import type * as React from 'react'
import { ICON_NAMES, isIconName, type IconName } from '../icons'
import { ICON_CATEGORIES, ICON_CATEGORY_META, ICON_CATEGORY_OF, type IconCategory } from '../icon-categories'
import { ICON_TERMS } from '../internal/icon-terms'

/** Fitzpatrick skin-tone index (`0` = default neutral yellow, `1`–`5` = light to dark). */
export type EmojiSkinTone = 0 | 1 | 2 | 3 | 4 | 5

/** Kind of selectable item rendered inside `EmojiPicker`. */
export type PickerItemKind = 'emoji' | 'icon' | 'custom'

/** Built-in Unicode emoji category identifier. */
export type EmojiCategoryId =
  | 'smileys'
  | 'people'
  | 'nature'
  | 'food'
  | 'travel'
  | 'activities'
  | 'objects'
  | 'symbols'
  | 'flags'

/** Category tab metadata for an emoji, icon, or custom set. */
export interface EmojiPickerCategory {
  /** Stable category identifier referenced by `EmojiPickerItem.category`. */
  readonly id: string
  /** Visible heading and accessible tab label. */
  readonly label: string
  /** Semantic Sigrid `IconName` drawn in the category tab bar. */
  readonly icon?: IconName | undefined
  /** Optional custom tab node (for example a workspace mark for team symbols). */
  readonly iconNode?: React.ReactNode | undefined
}

/** One selectable symbol in `EmojiPicker`: an emoji, a Sigrid semantic `Icon`, or a custom image/glyph. */
export interface EmojiPickerItem {
  /** Unique stable identifier within its set (hexcode for emoji, `icon:<name>` for icons, or custom id). */
  readonly id: string
  /** What kind of glyph this item represents. */
  readonly kind: PickerItemKind
  /** Canonical value emitted on selection (emoji string, Sigrid `IconName`, or custom shortcode/value). */
  readonly value: string
  /** Human-readable name displayed in the preview bar and read by screen readers. */
  readonly label: string
  /** Category id matching an `EmojiPickerCategory.id`. */
  readonly category: string
  /** Optional primary shortcode without colons (e.g. `'rocket'`, `'thumbs_up'`, `'lgtm'`). */
  readonly shortcode?: string | undefined
  /** Additional search keywords and bilingual aliases. */
  readonly keywords?: readonly string[] | undefined
  /** Whether Fitzpatrick skin tones apply (`true`), or explicit per-tone Unicode overrides. */
  readonly skins?: boolean | Readonly<Partial<Record<EmojiSkinTone, string>>> | undefined
  /** Semantic Sigrid icon name when `kind === 'icon'`. */
  readonly iconName?: IconName | undefined
  /** Image URL (`https:`, `http:`, `data:image/`, or `/`) when `kind === 'custom'`. */
  readonly src?: string | undefined
  /** Optional custom renderer when `kind === 'custom'`. */
  readonly render?: (() => React.ReactNode) | undefined
  /** Unicode emoji version (used by `emojiVersion` filtering). */
  readonly version?: number | undefined
  /** Disables selection of this item. */
  readonly disabled?: boolean | undefined
}

/** A switchable collection of categories and items (emojis, Sigrid icons, or any custom symbol set). */
export interface EmojiPickerSet {
  /** Unique set id (e.g. `'emoji'`, `'icon'`, `'team'`). */
  readonly id: string
  /** Label shown in the set switcher when multiple sets are present. */
  readonly label: string
  /** Optional Sigrid `IconName` shown beside the set label. */
  readonly icon?: IconName | undefined
  /** Categories shown in the tab bar and section headers for this set. */
  readonly categories: readonly EmojiPickerCategory[]
  /** Selectable items belonging to this set. */
  readonly items: readonly EmojiPickerItem[]
  /** Enables the Fitzpatrick skin-tone menu in the footer while this set is active. */
  readonly supportsSkinTone?: boolean | undefined
  /** Enables the icon-colour menu in the footer while this set is active (when `iconColors` is configured). */
  readonly supportsColor?: boolean | undefined
  /** Optional custom placeholder for the search box while this set is active. */
  readonly searchPlaceholder?: string | undefined
  /** Optional idle prompt in the preview bar while this set is active. */
  readonly emptyPreview?: string | undefined
}

/** Subset of standard `emojibase-data` compact JSON fields supported by `normalizeEmojibaseData`. */
export interface EmojibaseRawEntry {
  readonly hexcode: string
  readonly unicode?: string | undefined
  readonly emoji?: string | undefined
  readonly label: string
  readonly group?: number | undefined
  readonly tags?: readonly string[] | undefined
  readonly shortcodes?: readonly string[] | undefined
  readonly version?: number | undefined
  readonly skins?: readonly {
    readonly hexcode?: string | undefined
    readonly unicode?: string | undefined
    readonly emoji?: string | undefined
    readonly tone?: number | readonly number[] | undefined
  }[] | undefined
}

/** Fitzpatrick modifier codepoints indexed by `EmojiSkinTone` (`0` = none, `1`–`5` = U+1F3FB–U+1F3FF). */
const SKIN_TONE_CODEPOINTS: Readonly<Record<EmojiSkinTone, number | null>> = {
  0: null,
  1: 0x1f3fb,
  2: 0x1f3fc,
  3: 0x1f3fd,
  4: 0x1f3fe,
  5: 0x1f3ff,
}

const SKIN_TONE_REGEX = /[\u{1F3FB}-\u{1F3FF}]/gu
const FE0F_REGEX = /\uFE0F/g

/** Converts a hyphen-separated Unicode hexcode (e.g. `'1F44D'` or `'2764-FE0F'`) into its glyph string. */
export function hexcodeToEmoji(hexcode: string): string {
  const parts = hexcode.split('-').map((part) => Number.parseInt(part, 16))
  return String.fromCodePoint(...parts)
}

/** Removes Fitzpatrick skin-tone modifiers so pasted or stored toned emojis match their base entry. */
export function stripSkinTone(value: string): string {
  return value.replace(SKIN_TONE_REGEX, '')
}

/** Applies a Fitzpatrick skin-tone modifier (`0`–`5`) to a base emoji according to Unicode UTS #51. */
export function applySkinTone(baseEmoji: string, tone: EmojiSkinTone): string {
  const modifier = SKIN_TONE_CODEPOINTS[tone]
  if (modifier === null) return baseEmoji
  const clean = stripSkinTone(baseEmoji)
  const modChar = String.fromCodePoint(modifier)
  const zwjIndex = clean.indexOf('\u200D')
  if (zwjIndex > 0) {
    const head = clean.slice(0, zwjIndex).replace(FE0F_REGEX, '')
    return `${head}${modChar}${clean.slice(zwjIndex)}`
  }
  return `${clean.replace(FE0F_REGEX, '')}${modChar}`
}

/** Resolves the rendered string value of an item under the active Fitzpatrick skin tone. */
export function getPickerItemValue(item: EmojiPickerItem, skinTone: EmojiSkinTone = 0): string {
  if (item.kind !== 'emoji' || skinTone === 0 || !item.skins) return item.value
  if (item.skins === true) return applySkinTone(item.value, skinTone)
  return item.skins[skinTone] ?? applySkinTone(item.value, skinTone)
}

/** Raised hand preview glyph (`U+270B`) rendered for each skin-tone option in `EmojiPickerSkinTone`. */
export const SKIN_TONE_PREVIEW_EMOJI = hexcodeToEmoji('270B')

/** Canonical Unicode emoji categories paired with Sigrid semantic `IconName` tabs. */
export const EMOJI_PICKER_CATEGORIES: readonly (EmojiPickerCategory & { readonly id: EmojiCategoryId; readonly icon: IconName })[] = [
  { id: 'smileys', label: 'Smileys & emotion', icon: 'smile' },
  { id: 'people', label: 'People & body', icon: 'account' },
  { id: 'nature', label: 'Animals & nature', icon: 'pawPrint' },
  { id: 'food', label: 'Food & drink', icon: 'coffee' },
  { id: 'travel', label: 'Travel & places', icon: 'plane' },
  { id: 'activities', label: 'Activities', icon: 'trophy' },
  { id: 'objects', label: 'Objects', icon: 'lightbulb' },
  { id: 'symbols', label: 'Symbols', icon: 'love' },
  { id: 'flags', label: 'Flags', icon: 'flag' },
]

/** Default Sigrid semantic icon for each `IconCategory` tab. */
const ICON_CATEGORY_ICONS: Readonly<Record<IconCategory, IconName>> = {
  navigation: 'compass',
  actions: 'sliders',
  files: 'folder',
  communication: 'comment',
  time: 'clock',
  finance: 'wallet',
  charts: 'stats',
  development: 'code',
  media: 'image',
  security: 'security',
  lifestyle: 'heartPulse',
}

/** Compact tuple representation of a built-in emoji: `[hexcode, shortcode, label, keywords, skin?, version?]`. */
type EmojiTuple = readonly [
  hexcode: string,
  shortcode: string,
  label: string,
  keywords: string,
  skin?: 1 | 0,
  version?: number,
]

const RAW_EMOJI_GROUPS: Readonly<Record<EmojiCategoryId, readonly EmojiTuple[]>> = {
  smileys: [
    ['1F600', 'grinning', 'Grinning face', 'smile happy gioia sorriso'],
    ['1F603', 'smiley', 'Grinning face with big eyes', 'smile happy sorriso felice'],
    ['1F604', 'smile', 'Grinning face with smiling eyes', 'happy laugh sorriso'],
    ['1F601', 'grin', 'Beaming face with smiling eyes', 'happy smile denti'],
    ['1F606', 'laughing', 'Grinning squinting face', 'haha lol ridere'],
    ['1F605', 'sweat_smile', 'Grinning face with sweat', 'relief nervous sollievo'],
    ['1F923', 'rofl', 'Rolling on the floor laughing', 'lol haha ridere'],
    ['1F602', 'joy', 'Face with tears of joy', 'laugh funny lol risata'],
    ['1F642', 'slightly_smiling_face', 'Slightly smiling face', 'smile gentle sorriso'],
    ['1F643', 'upside_down_face', 'Upside-down face', 'silly irony sottosopra'],
    ['1FAE0', 'melting_face', 'Melting face', 'hot awkward sciogliersi', 0, 14],
    ['1F609', 'wink', 'Winking face', 'flirt joke occhiolino'],
    ['1F60A', 'blush', 'Smiling face with smiling eyes', 'warm happy arrossire'],
    ['1F607', 'innocent', 'Smiling face with halo', 'angel good angelo'],
    ['1F970', 'smiling_face_with_three_hearts', 'Smiling face with hearts', 'love adore amore'],
    ['1F60D', 'heart_eyes', 'Smiling face with heart-eyes', 'love crush innamorato'],
    ['1F929', 'star_struck', 'Star-struck', 'wow amazed stelle'],
    ['1F618', 'kissing_heart', 'Face blowing a kiss', 'love kiss bacio'],
    ['1F60B', 'yum', 'Face savoring food', 'delicious tasty buono'],
    ['1F61C', 'stuck_out_tongue_winking_eye', 'Winking face with tongue', 'playful scherzo'],
    ['1F92A', 'zany_face', 'Zany face', 'crazy goofy pazzo'],
    ['1F911', 'money_mouth_face', 'Money-mouth face', 'rich cash soldi'],
    ['1F917', 'hugs', 'Smiling face with open hands', 'hug abbraccio'],
    ['1F92D', 'hand_over_mouth', 'Face with hand over mouth', 'oops giggle'],
    ['1F92B', 'shushing_face', 'Shushing face', 'quiet secret silenzio'],
    ['1F914', 'thinking', 'Thinking face', 'hmm idea pensare'],
    ['1FAE1', 'saluting_face', 'Saluting face', 'respect ok saluto', 0, 14],
    ['1F910', 'zipper_mouth_face', 'Zipper-mouth face', 'secret muted zitto'],
    ['1F928', 'raised_eyebrow', 'Face with raised eyebrow', 'skeptic doubt dubbio'],
    ['1F610', 'neutral_face', 'Neutral face', 'meh blank neutro'],
    ['1F611', 'expressionless', 'Expressionless face', 'flat blank'],
    ['1F636', 'no_mouth', 'Face without mouth', 'silent muto'],
    ['1FAE5', 'dotted_line_face', 'Dotted line face', 'invisible hidden', 0, 14],
    ['1F60F', 'smirk', 'Smirking face', 'sly smug'],
    ['1F612', 'unamused', 'Unamused face', 'bored annoyed annoiato'],
    ['1F644', 'roll_eyes', 'Face with rolling eyes', 'annoyed whatever'],
    ['1F62C', 'grimacing', 'Grimacing face', 'awkward eek'],
    ['1F60C', 'relieved', 'Relieved face', 'calm peace sollievo'],
    ['1F614', 'pensive', 'Pensive face', 'sad thoughtful triste'],
    ['1F62A', 'sleepy', 'Sleepy face', 'tired sonno'],
    ['1F634', 'sleeping', 'Sleeping face', 'zzz nap dormire'],
    ['1F637', 'mask', 'Face with medical mask', 'sick health mascherina'],
    ['1F912', 'face_with_thermometer', 'Face with thermometer', 'fever sick febbre'],
    ['1F922', 'nauseated_face', 'Nauseated face', 'sick gross nausea'],
    ['1F975', 'hot_face', 'Hot face', 'heat sweat caldo'],
    ['1F976', 'cold_face', 'Cold face', 'freeze winter freddo'],
    ['1F974', 'woozy_face', 'Woozy face', 'dizzy stordito'],
    ['1F92F', 'exploding_head', 'Exploding head', 'mind blown shock'],
    ['1F920', 'cowboy_hat_face', 'Cowboy hat face', 'yeehaw western'],
    ['1F973', 'partying_face', 'Partying face', 'celebrate birthday festa'],
    ['1F978', 'disguised_face', 'Disguised face', 'incognito glasses', 0, 13],
    ['1F60E', 'sunglasses', 'Smiling face with sunglasses', 'cool occhiali'],
    ['1F913', 'nerd_face', 'Nerd face', 'geek study occhiali'],
    ['1F9D0', 'monocle_face', 'Face with monocle', 'inspect review'],
    ['1F615', 'confused', 'Confused face', 'unsure confuso'],
    ['1F61F', 'worried', 'Worried face', 'anxious preoccupato'],
    ['1F62E', 'open_mouth', 'Face with open mouth', 'surprised oh'],
    ['1F632', 'astonished', 'Astonished face', 'shocked stupito'],
    ['1F633', 'flushed', 'Flushed face', 'embarrassed blush'],
    ['1F97A', 'pleading_face', 'Pleading face', 'please puppy'],
    ['1F979', 'face_holding_back_tears', 'Face holding back tears', 'moved proud commosso', 0, 14],
    ['1F622', 'cry', 'Crying face', 'sad tear piangere'],
    ['1F62D', 'sob', 'Loudly crying face', 'sad tears pianto'],
    ['1F631', 'scream', 'Face screaming in fear', 'shock scared paura'],
    ['1F624', 'triumph', 'Face with steam from nose', 'proud huff'],
    ['1F621', 'rage', 'Enraged face', 'angry mad arrabbiato'],
    ['1F620', 'angry', 'Angry face', 'mad arrabbiato'],
    ['1F92C', 'cursing_face', 'Face with symbols on mouth', 'swear angry'],
    ['1F608', 'smiling_imp', 'Smiling face with horns', 'devil diavolo'],
    ['1F480', 'skull', 'Skull', 'dead teschio'],
    ['1F4A9', 'poop', 'Pile of poo', 'funny'],
    ['1F921', 'clown_face', 'Clown face', 'circus pagliaccio'],
    ['1F47B', 'ghost', 'Ghost', 'halloween fantasma'],
    ['1F47D', 'alien', 'Alien', 'ufo space alieno'],
    ['1F916', 'robot', 'Robot', 'ai bot automazione'],
    ['2764-FE0F', 'heart', 'Red heart', 'love like cuore amore'],
    ['1F9E1', 'orange_heart', 'Orange heart', 'love cuore'],
    ['1F49B', 'yellow_heart', 'Yellow heart', 'love cuore'],
    ['1F49A', 'green_heart', 'Green heart', 'love cuore'],
    ['1F499', 'blue_heart', 'Blue heart', 'love cuore'],
    ['1F49C', 'purple_heart', 'Purple heart', 'love cuore'],
    ['1F5A4', 'black_heart', 'Black heart', 'love cuore'],
    ['1FA77', 'pink_heart', 'Pink heart', 'love cuore rosa', 0, 15],
    ['1F494', 'broken_heart', 'Broken heart', 'sad cuore spezzato'],
    ['1F4AF', '100', 'Hundred points', 'perfect score cento'],
    ['1F4A5', 'boom', 'Collision', 'explosion bang'],
    ['1F4AB', 'dizzy', 'Dizzy', 'star sparkle'],
    ['1F4AC', 'speech_balloon', 'Speech balloon', 'chat comment messaggio'],
    ['1F4AD', 'thought_balloon', 'Thought balloon', 'idea pensiero'],
    ['1F4A4', 'zzz', 'ZZZ', 'sleep tired'],
  ],
  people: [
    ['1F44B', 'wave', 'Waving hand', 'hello hi bye ciao saluto', 1],
    ['1F91A', 'raised_back_of_hand', 'Raised back of hand', 'stop hand mano', 1],
    ['270B', 'raised_hand', 'Raised hand', 'stop high five mano', 1],
    ['1F596', 'vulcan_salute', 'Vulcan salute', 'spock live long', 1],
    ['1F44C', 'ok_hand', 'OK hand', 'perfect ok bene', 1],
    ['1F90C', 'pinched_fingers', 'Pinched fingers', 'italian gesture mano', 1, 13],
    ['270C-FE0F', 'v', 'Victory hand', 'peace two vittoria', 1],
    ['1F91E', 'crossed_fingers', 'Crossed fingers', 'luck hope fortuna', 1],
    ['1F91F', 'love_you_gesture', 'Love-you gesture', 'ily rock', 1],
    ['1F918', 'metal', 'Sign of the horns', 'rock music', 1],
    ['1F448', 'point_left', 'Backhand index pointing left', 'left sinistra', 1],
    ['1F449', 'point_right', 'Backhand index pointing right', 'right destra', 1],
    ['1F446', 'point_up_2', 'Backhand index pointing up', 'up su', 1],
    ['1F447', 'point_down', 'Backhand index pointing down', 'down giu', 1],
    ['261D-FE0F', 'point_up', 'Index pointing up', 'idea wait', 1],
    ['1F44D', 'thumbs_up', 'Thumbs up', 'yes ok approve like pollice bene', 1],
    ['1F44E', 'thumbs_down', 'Thumbs down', 'no dislike pollice giu', 1],
    ['270A', 'fist', 'Raised fist', 'power solid pugno', 1],
    ['1F44A', 'facepunch', 'Oncoming fist', 'bump punch pugno', 1],
    ['1F44F', 'clap', 'Clapping hands', 'applause bravo applausi', 1],
    ['1F64C', 'raised_hands', 'Raising hands', 'hooray celebrate evviva', 1],
    ['1FAF6', 'heart_hands', 'Heart hands', 'love thanks cuore mani', 1, 14],
    ['1F91D', 'handshake', 'Handshake', 'deal agree accordo stretta', 1],
    ['1F64F', 'pray', 'Folded hands', 'thanks please grazie prego', 1],
    ['270D-FE0F', 'writing_hand', 'Writing hand', 'write note scrivere', 1],
    ['1F4AA', 'muscle', 'Flexed biceps', 'strong gym forza', 1],
    ['1F9E0', 'brain', 'Brain', 'smart think cervello'],
    ['1F440', 'eyes', 'Eyes', 'look watch occhi'],
    ['1F441-FE0F', 'eye', 'Eye', 'see view occhio'],
    ['1F442', 'ear', 'Ear', 'listen orecchio', 1],
    ['1F476', 'baby', 'Baby', 'child bambino', 1],
    ['1F9D1', 'adult', 'Person', 'user human persona', 1],
    ['1F469-200D-1F4BB', 'woman_technologist', 'Woman technologist', 'developer code programmatrice', 1],
    ['1F468-200D-1F4BB', 'man_technologist', 'Man technologist', 'developer code programmatore', 1],
    ['1F9D1-200D-1F3A8', 'artist', 'Artist', 'design paint artista', 1],
    ['1F9D1-200D-1F680', 'astronaut', 'Astronaut', 'space launch astronauta', 1],
    ['1F926', 'facepalm', 'Person facepalming', 'doh mistake', 1],
    ['1F937', 'shrug', 'Person shrugging', 'idk dunno boh', 1],
    ['1F3C3', 'runner', 'Person running', 'run sport corsa', 1],
    ['1F483', 'dancer', 'Woman dancing', 'dance party ballo', 1],
    ['1F9D8', 'lotus_position', 'Person in lotus position', 'yoga zen calma', 1],
    ['1F465', 'busts_in_silhouette', 'Busts in silhouette', 'team users gruppo'],
  ],
  nature: [
    ['1F436', 'dog', 'Dog face', 'puppy pet cane'],
    ['1F431', 'cat', 'Cat face', 'kitty pet gatto'],
    ['1F42D', 'mouse', 'Mouse face', 'rodent topo'],
    ['1F430', 'rabbit', 'Rabbit face', 'bunny coniglio'],
    ['1F98A', 'fox_face', 'Fox', 'animal volpe'],
    ['1F43B', 'bear', 'Bear', 'animal orso'],
    ['1F43C', 'panda_face', 'Panda', 'bear panda'],
    ['1F428', 'koala', 'Koala', 'animal'],
    ['1F981', 'lion', 'Lion', 'king leone'],
    ['1F42E', 'cow', 'Cow face', 'farm mucca'],
    ['1F437', 'pig', 'Pig face', 'farm maiale'],
    ['1F438', 'frog', 'Frog', 'amphibian rana'],
    ['1F435', 'monkey_face', 'Monkey face', 'ape scimmia'],
    ['1F427', 'penguin', 'Penguin', 'bird pinguino'],
    ['1F426', 'bird', 'Bird', 'fly uccello'],
    ['1F989', 'owl', 'Owl', 'wise night gufo'],
    ['1F984', 'unicorn', 'Unicorn', 'magic unicorno'],
    ['1F41D', 'bee', 'Honeybee', 'insect ape'],
    ['1F98B', 'butterfly', 'Butterfly', 'insect farfalla'],
    ['1F41B', 'bug', 'Bug', 'insect issue insetto'],
    ['1F422', 'turtle', 'Turtle', 'slow tartaruga'],
    ['1F419', 'octopus', 'Octopus', 'sea polpo'],
    ['1F42C', 'dolphin', 'Dolphin', 'sea delfino'],
    ['1F433', 'whale', 'Spouting whale', 'sea docker balena'],
    ['1F43E', 'feet', 'Paw prints', 'pet zampa'],
    ['1F331', 'seedling', 'Seedling', 'plant grow germoglio'],
    ['1F332', 'evergreen_tree', 'Evergreen tree', 'pine forest pino'],
    ['1F334', 'palm_tree', 'Palm tree', 'beach palma'],
    ['1F335', 'cactus', 'Cactus', 'desert pianta'],
    ['1F340', 'four_leaf_clover', 'Four leaf clover', 'luck quadrifoglio'],
    ['1F341', 'maple_leaf', 'Maple leaf', 'autumn foglia'],
    ['1F338', 'cherry_blossom', 'Cherry blossom', 'flower spring fiore'],
    ['1F339', 'rose', 'Rose', 'flower rosa'],
    ['1F33B', 'sunflower', 'Sunflower', 'flower girasole'],
    ['1F30D', 'earth_africa', 'Globe showing Europe-Africa', 'world terra mondo'],
    ['1F319', 'crescent_moon', 'Crescent moon', 'night dark luna'],
    ['2600-FE0F', 'sunny', 'Sun', 'light day sole'],
    ['2B50', 'star', 'Star', 'favorite stella'],
    ['1F31F', 'star2', 'Glowing star', 'shine stella'],
    ['2601-FE0F', 'cloud', 'Cloud', 'weather nuvola'],
    ['1F327-FE0F', 'cloud_with_rain', 'Cloud with rain', 'weather pioggia'],
    ['26A1', 'zap', 'High voltage', 'lightning fast fulmine'],
    ['2744-FE0F', 'snowflake', 'Snowflake', 'winter cold neve'],
    ['1F525', 'fire', 'Fire', 'hot flame lit fuoco'],
    ['1F4A7', 'droplet', 'Droplet', 'water goccia acqua'],
    ['1F30A', 'ocean', 'Water wave', 'sea onda mare'],
    ['1F308', 'rainbow', 'Rainbow', 'color arcobaleno'],
  ],
  food: [
    ['1F34E', 'apple', 'Red apple', 'fruit mela'],
    ['1F34F', 'green_apple', 'Green apple', 'fruit mela verde'],
    ['1F34A', 'tangerine', 'Tangerine', 'orange citrus arancia'],
    ['1F34B', 'lemon', 'Lemon', 'citrus limone'],
    ['1F34C', 'banana', 'Banana', 'fruit'],
    ['1F349', 'watermelon', 'Watermelon', 'summer anguria'],
    ['1F353', 'strawberry', 'Strawberry', 'berry fragola'],
    ['1F351', 'peach', 'Peach', 'fruit pesca'],
    ['1F352', 'cherries', 'Cherries', 'fruit ciliegie'],
    ['1F951', 'avocado', 'Avocado', 'green healthy'],
    ['1F345', 'tomato', 'Tomato', 'pomodoro'],
    ['1F955', 'carrot', 'Carrot', 'vegetable carota'],
    ['1F33D', 'corn', 'Ear of corn', 'mais'],
    ['1F35E', 'bread', 'Bread', 'bakery pane'],
    ['1F950', 'croissant', 'Croissant', 'breakfast cornetto'],
    ['1F9C0', 'cheese', 'Cheese wedge', 'formaggio'],
    ['1F373', 'fried_egg', 'Cooking', 'egg breakfast uovo'],
    ['1F957', 'green_salad', 'Green salad', 'healthy insalata'],
    ['1F355', 'pizza', 'Pizza', 'italian food'],
    ['1F354', 'hamburger', 'Hamburger', 'burger panino'],
    ['1F35F', 'fries', 'French fries', 'patatine'],
    ['1F32E', 'taco', 'Taco', 'mexican'],
    ['1F35D', 'spaghetti', 'Spaghetti', 'pasta italian'],
    ['1F35C', 'ramen', 'Steaming bowl', 'noodles soup'],
    ['1F363', 'sushi', 'Sushi', 'japanese'],
    ['1F370', 'cake', 'Shortcake', 'dessert torta'],
    ['1F382', 'birthday', 'Birthday cake', 'party compleanno torta'],
    ['1F36A', 'cookie', 'Cookie', 'biscuit biscotto'],
    ['1F36B', 'chocolate_bar', 'Chocolate bar', 'sweet cioccolato'],
    ['1F369', 'doughnut', 'Doughnut', 'donut ciambella'],
    ['1F366', 'icecream', 'Soft ice cream', 'gelato'],
    ['2615', 'coffee', 'Hot beverage', 'espresso tea cafe caffe'],
    ['1F375', 'tea', 'Teacup without handle', 'green tea te'],
    ['1F37A', 'beer', 'Beer mug', 'drink birra'],
    ['1F377', 'wine_glass', 'Wine glass', 'drink vino'],
    ['1F378', 'cocktail', 'Cocktail glass', 'drink aperitivo'],
    ['1F942', 'clinking_glasses', 'Clinking glasses', 'cheers toast cin cin'],
    ['1F37D-FE0F', 'plate_with_cutlery', 'Fork and knife with plate', 'meal dinner pranzo cena'],
  ],
  travel: [
    ['1F697', 'car', 'Automobile', 'drive auto macchina'],
    ['1F695', 'taxi', 'Taxi', 'cab'],
    ['1F68C', 'bus', 'Bus', 'transit autobus'],
    ['1F686', 'train2', 'Train', 'rail treno'],
    ['1F6B2', 'bike', 'Bicycle', 'cycle bici'],
    ['1F6F5', 'motor_scooter', 'Motor scooter', 'vespa'],
    ['2708-FE0F', 'airplane', 'Airplane', 'flight travel aereo'],
    ['1F680', 'rocket', 'Rocket', 'launch ship deploy space razzo'],
    ['1F6F8', 'flying_saucer', 'Flying saucer', 'ufo'],
    ['1F6A2', 'ship', 'Ship', 'boat cruise nave'],
    ['26F5', 'boat', 'Sailboat', 'sailing barca'],
    ['2693', 'anchor', 'Anchor', 'harbor ancora'],
    ['1F3E0', 'house', 'House', 'home casa'],
    ['1F3E2', 'office', 'Office building', 'work lavoro ufficio'],
    ['1F3E5', 'hospital', 'Hospital', 'health ospedale'],
    ['1F3E6', 'bank', 'Bank', 'finance banca'],
    ['1F3EB', 'school', 'School', 'study scuola'],
    ['1F3F0', 'european_castle', 'Castle', 'castello'],
    ['1F5FC', 'tokyo_tower', 'Tokyo tower', 'japan'],
    ['1F5FD', 'statue_of_liberty', 'Statue of Liberty', 'new york'],
    ['1F3D4-FE0F', 'mountain_snow', 'Snow-capped mountain', 'alps montagna'],
    ['1F3D5-FE0F', 'camping', 'Camping', 'tent outdoor tenda'],
    ['1F3D6-FE0F', 'beach_umbrella', 'Beach with umbrella', 'vacation spiaggia'],
    ['1F3DD-FE0F', 'desert_island', 'Desert island', 'isola'],
    ['1F307', 'city_sunset', 'Cityscape at dusk', 'tramonto'],
    ['1F303', 'night_with_stars', 'Night with stars', 'notte'],
    ['1F5FA-FE0F', 'world_map', 'World map', 'travel mappa'],
    ['1F9ED', 'compass', 'Compass', 'navigate bussola'],
    ['1F9F3', 'luggage', 'Luggage', 'travel suitcase valigia'],
  ],
  activities: [
    ['26BD', 'soccer', 'Soccer ball', 'football calcio'],
    ['1F3C0', 'basketball', 'Basketball', 'sport basket'],
    ['1F3BE', 'tennis', 'Tennis', 'sport'],
    ['1F3D0', 'volleyball', 'Volleyball', 'pallavolo'],
    ['1F3C8', 'football', 'American football', 'sport'],
    ['26BE', 'baseball', 'Baseball', 'sport'],
    ['1F3B3', 'bowling', 'Bowling', 'game'],
    ['1F3D3', 'ping_pong', 'Ping pong', 'table tennis'],
    ['1F3CB-FE0F', 'weight_lifting', 'Person lifting weights', 'gym fitness palestra', 1],
    ['1F3C6', 'trophy', 'Trophy', 'win award premio coppa'],
    ['1F947', 'first_place_medal', '1st place medal', 'gold oro'],
    ['1F3AF', 'dart', 'Bullseye', 'target goal obiettivo'],
    ['1F3AE', 'video_game', 'Video game', 'controller play gioco'],
    ['1F3B2', 'game_die', 'Game die', 'dice random dado'],
    ['1F9E9', 'jigsaw', 'Puzzle piece', 'plugin feature puzzle'],
    ['265F-FE0F', 'chess_pawn', 'Chess pawn', 'strategy scacchi'],
    ['1F3A8', 'art', 'Artist palette', 'design color arte colori'],
    ['1F3AD', 'performing_arts', 'Performing arts', 'theater teatro'],
    ['1F3AC', 'clapper', 'Clapper board', 'movie film cinema'],
    ['1F3A4', 'microphone', 'Microphone', 'voice audio microfono'],
    ['1F3A7', 'headphones', 'Headphone', 'music audio cuffie'],
    ['1F3B5', 'musical_note', 'Musical note', 'music song musica'],
    ['1F3B8', 'guitar', 'Guitar', 'music chitarra'],
    ['1F3B9', 'musical_keyboard', 'Musical keyboard', 'piano'],
    ['1F389', 'tada', 'Party popper', 'congrats celebrate festa'],
    ['1F38A', 'confetti_ball', 'Confetti ball', 'celebrate coriandoli'],
    ['1F388', 'balloon', 'Balloon', 'party palloncino'],
    ['1F381', 'gift', 'Wrapped gift', 'present regalo'],
    ['2728', 'sparkles', 'Sparkles', 'magic new ai scintille'],
  ],
  objects: [
    ['231A', 'watch', 'Watch', 'time orologio'],
    ['1F4F1', 'iphone', 'Mobile phone', 'smartphone telefono'],
    ['1F4BB', 'computer', 'Laptop', 'code work pc portatile'],
    ['2328-FE0F', 'keyboard', 'Keyboard', 'type tastiera'],
    ['1F5A5-FE0F', 'desktop_computer', 'Desktop computer', 'monitor schermo'],
    ['1F5B1-FE0F', 'computer_mouse', 'Computer mouse', 'pointer'],
    ['1F4F7', 'camera', 'Camera', 'photo fotocamera'],
    ['1F4F9', 'video_camera', 'Video camera', 'film video'],
    ['1F50D', 'mag', 'Magnifying glass tilted left', 'search find cerca'],
    ['1F4A1', 'bulb', 'Light bulb', 'idea tip lampadina'],
    ['1F526', 'flashlight', 'Flashlight', 'torcia'],
    ['1F4D4', 'notebook_with_decorative_cover', 'Notebook', 'notes quaderno'],
    ['1F4D6', 'book', 'Open book', 'read docs libro'],
    ['1F4DA', 'books', 'Books', 'library libri'],
    ['1F4C4', 'page_facing_up', 'Page facing up', 'doc file documento'],
    ['1F4C1', 'file_folder', 'File folder', 'directory cartella'],
    ['1F4C2', 'open_file_folder', 'Open file folder', 'directory cartella'],
    ['1F4C5', 'date', 'Calendar', 'schedule calendario data'],
    ['1F4CC', 'pushpin', 'Pushpin', 'pin puntina'],
    ['1F4CE', 'paperclip', 'Paperclip', 'attach allegato'],
    ['270F-FE0F', 'pencil2', 'Pencil', 'edit write matita'],
    ['1F58A-FE0F', 'pen', 'Pen', 'write penna'],
    ['2702-FE0F', 'scissors', 'Scissors', 'cut forbici'],
    ['1F4E7', 'email', 'E-mail', 'mail inbox posta'],
    ['1F4E6', 'package', 'Package', 'release box pacchetto'],
    ['1F512', 'lock', 'Locked', 'security private lucchetto'],
    ['1F513', 'unlock', 'Unlocked', 'open aperto'],
    ['1F511', 'key', 'Key', 'password auth chiave'],
    ['1F528', 'hammer', 'Hammer', 'build fix martello'],
    ['1F527', 'wrench', 'Wrench', 'tool config chiave inglese'],
    ['2699-FE0F', 'gear', 'Gear', 'settings config ingranaggio'],
    ['1F9EA', 'test_tube', 'Test tube', 'lab science experiment'],
    ['1F52C', 'microscope', 'Microscope', 'research microscopio'],
    ['1F4B0', 'moneybag', 'Money bag', 'finance cash soldi risparmio risparmi'],
    ['1F4B3', 'credit_card', 'Credit card', 'payment carta'],
    ['1F9FE', 'receipt', 'Receipt', 'bill invoice scontrino'],
    ['1F4CA', 'bar_chart', 'Bar chart', 'analytics stats grafico'],
    ['1F4C8', 'chart_with_upwards_trend', 'Chart increasing', 'growth trend crescita'],
    ['1F514', 'bell', 'Bell', 'notification alert campanella'],
    ['1F5D1-FE0F', 'wastebasket', 'Wastebasket', 'delete trash cestino'],
    ['1F517', 'link', 'Link', 'url chain collegamento'],
    ['1F9F2', 'magnet', 'Magnet', 'attrazione'],
    ['1F52E', 'crystal_ball', 'Crystal ball', 'predict future'],
  ],
  symbols: [
    ['2705', 'white_check_mark', 'Check mark button', 'done ok yes fatto spunta'],
    ['2714-FE0F', 'heavy_check_mark', 'Check mark', 'done ok spunta'],
    ['274C', 'x', 'Cross mark', 'no error cancel errore'],
    ['2757', 'exclamation', 'Red exclamation mark', 'important alert attenzione'],
    ['2753', 'question', 'Red question mark', 'help ask domanda'],
    ['26A0-FE0F', 'warning', 'Warning', 'caution alert avviso'],
    ['1F6AB', 'no_entry_sign', 'Prohibited', 'ban stop vietato'],
    ['267B-FE0F', 'recycle', 'Recycling symbol', 'green riciclo'],
    ['1F504', 'arrows_counterclockwise', 'Counterclockwise arrows button', 'refresh sync ricarica'],
    ['1F501', 'repeat', 'Repeat button', 'loop ripeti'],
    ['27A1-FE0F', 'arrow_right', 'Right arrow', 'next destra'],
    ['2B05-FE0F', 'arrow_left', 'Left arrow', 'back sinistra'],
    ['2B06-FE0F', 'arrow_up', 'Up arrow', 'su'],
    ['2B07-FE0F', 'arrow_down', 'Down arrow', 'giu'],
    ['2795', 'heavy_plus_sign', 'Plus', 'add piu'],
    ['2796', 'heavy_minus_sign', 'Minus', 'remove meno'],
    ['2139-FE0F', 'information_source', 'Information', 'info'],
    ['1F195', 'new', 'NEW button', 'nuovo'],
    ['1F192', 'cool', 'COOL button', 'bello'],
    ['1F197', 'ok', 'OK button', 'bene'],
    ['1F51D', 'top', 'TOP arrow', 'best'],
    ['1F534', 'red_circle', 'Red circle', 'dot rosso'],
    ['1F7E0', 'orange_circle', 'Orange circle', 'dot arancione'],
    ['1F7E1', 'yellow_circle', 'Yellow circle', 'dot giallo'],
    ['1F7E2', 'green_circle', 'Green circle', 'dot online verde'],
    ['1F535', 'large_blue_circle', 'Blue circle', 'dot blu'],
    ['1F7E3', 'purple_circle', 'Purple circle', 'dot viola'],
    ['26AB', 'black_circle', 'Black circle', 'dot nero'],
    ['26AA', 'white_circle', 'White circle', 'dot bianco'],
    ['1F536', 'large_orange_diamond', 'Large orange diamond', 'rombo'],
    ['1F537', 'large_blue_diamond', 'Large blue diamond', 'rombo'],
    ['267E-FE0F', 'infinity', 'Infinity', 'loop infinito'],
    ['00A9-FE0F', 'copyright', 'Copyright', 'legal'],
    ['2122-FE0F', 'tm', 'Trade mark', 'brand'],
  ],
  flags: [
    ['1F3C1', 'checkered_flag', 'Chequered flag', 'finish race traguardo'],
    ['1F6A9', 'triangular_flag_on_post', 'Triangular flag', 'milestone bandiera'],
    ['1F3F3-FE0F-200D-1F308', 'rainbow_flag', 'Rainbow flag', 'pride arcobaleno'],
    ['1F3F4-200D-2620-FE0F', 'pirate_flag', 'Pirate flag', 'pirata'],
    ['1F1EA-1F1FA', 'eu', 'Flag: European Union', 'europe europa ue'],
    ['1F1EE-1F1F9', 'it', 'Flag: Italy', 'italia italiano'],
    ['1F1FA-1F1F8', 'us', 'Flag: United States', 'usa america'],
    ['1F1EC-1F1E7', 'uk', 'Flag: United Kingdom', 'britain england regno unito'],
    ['1F1EB-1F1F7', 'fr', 'Flag: France', 'francia'],
    ['1F1E9-1F1EA', 'de', 'Flag: Germany', 'germania deutschland'],
    ['1F1EA-1F1F8', 'es', 'Flag: Spain', 'spagna'],
    ['1F1E8-1F1ED', 'ch', 'Flag: Switzerland', 'svizzera'],
    ['1F1EF-1F1F5', 'jp', 'Flag: Japan', 'giappone'],
    ['1F1F0-1F1F7', 'kr', 'Flag: South Korea', 'corea'],
    ['1F1E8-1F1E6', 'ca', 'Flag: Canada', 'canada'],
    ['1F1E7-1F1F7', 'br', 'Flag: Brazil', 'brasile'],
    ['1F1E6-1F1FA', 'au', 'Flag: Australia', 'australia'],
    ['1F1EE-1F1F3', 'in', 'Flag: India', 'india'],
    ['1F1F3-1F1F1', 'nl', 'Flag: Netherlands', 'olanda paesi bassi'],
    ['1F1F8-1F1EA', 'se', 'Flag: Sweden', 'svezia'],
  ],
}

function splitConceptName(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .toLowerCase()
    .trim()
}

function lookupSemanticTerms(name: string, includeParts: boolean): string[] {
  const normalized = splitConceptName(name)
  if (!normalized) return []
  const seen = new Set<string>()
  const addFrom = (key: string) => {
    const raw = Object.prototype.hasOwnProperty.call(ICON_TERMS, key) ? ICON_TERMS[key] : undefined
    if (!raw) return
    for (const part of raw.split('|')) {
      const trimmed = part.trim()
      if (trimmed) seen.add(trimmed)
    }
  }
  addFrom(normalized)
  if (includeParts) {
    const words = normalized.split(' ')
    if (words.length > 1) {
      for (let i = 0; i < words.length; i += 1) {
        addFrom(words[i]!)
        if (i + 1 < words.length) addFrom(`${words[i]} ${words[i + 1]}`)
      }
    }
  }
  return [...seen]
}

let cachedBuiltinEmojis: readonly EmojiPickerItem[] | null = null

/** Returns the lazily decoded built-in offline emoji catalog (300+ curated symbols across all 9 categories). */
export function getBuiltinEmojis(): readonly EmojiPickerItem[] {
  if (cachedBuiltinEmojis) return cachedBuiltinEmojis
  const items: EmojiPickerItem[] = []
  for (const category of EMOJI_PICKER_CATEGORIES) {
    const tuples = RAW_EMOJI_GROUPS[category.id]
    for (const [hexcode, shortcode, label, keywords, skin, version] of tuples) {
      const baseKeywords = keywords ? keywords.split(' ') : []
      const semantic = [
        ...lookupSemanticTerms(shortcode, false),
        ...lookupSemanticTerms(label, false),
      ]
      const merged = semantic.length > 0 ? [...new Set([...baseKeywords, ...semantic])] : baseKeywords
      items.push({
        id: hexcode,
        kind: 'emoji',
        value: hexcodeToEmoji(hexcode),
        label,
        category: category.id,
        shortcode,
        keywords: merged.length > 0 ? merged : undefined,
        skins: skin === 1 ? true : undefined,
        version: version ?? 12,
      })
    }
  }
  cachedBuiltinEmojis = items
  return items
}

/** Maps standard emojibase numeric group indices (0–9, skipping component group 2) to `EmojiCategoryId`. */
const EMOJIBASE_GROUP_MAP: Readonly<Record<number, EmojiCategoryId>> = {
  0: 'smileys',
  1: 'people',
  3: 'nature',
  4: 'food',
  5: 'travel',
  6: 'activities',
  7: 'objects',
  8: 'symbols',
  9: 'flags',
}

/** Converts standard `emojibase-data` compact JSON records into normalized `EmojiPickerItem[]`. */
export function normalizeEmojibaseData(raw: readonly EmojibaseRawEntry[]): EmojiPickerItem[] {
  const result: EmojiPickerItem[] = []
  for (const entry of raw) {
    if (entry.group === undefined) continue
    const category = EMOJIBASE_GROUP_MAP[entry.group]
    if (!category) continue
    const glyph = entry.unicode ?? entry.emoji ?? hexcodeToEmoji(entry.hexcode)
    let skins: Record<EmojiSkinTone, string> | undefined
    if (entry.skins && entry.skins.length > 0) {
      const map: Partial<Record<EmojiSkinTone, string>> = {}
      for (const skin of entry.skins) {
        const rawTone = Array.isArray(skin.tone) ? skin.tone[0] : skin.tone
        if (rawTone === 1 || rawTone === 2 || rawTone === 3 || rawTone === 4 || rawTone === 5) {
          const tone: EmojiSkinTone = rawTone
          map[tone] = skin.unicode ?? skin.emoji ?? (skin.hexcode ? hexcodeToEmoji(skin.hexcode) : applySkinTone(glyph, tone))
        }
      }
      if (Object.keys(map).length > 0) skins = map as Record<EmojiSkinTone, string>
    }
    const label = entry.label.length > 0 ? entry.label[0]!.toUpperCase() + entry.label.slice(1) : entry.hexcode
    result.push({
      id: entry.hexcode,
      kind: 'emoji',
      value: glyph,
      label,
      category,
      shortcode: entry.shortcodes?.[0],
      keywords: [...(entry.tags ?? []), ...(entry.shortcodes?.slice(1) ?? [])],
      skins,
      version: entry.version,
    })
  }
  return result
}

/** Options for `createEmojiSet`. */
export interface CreateEmojiSetOptions {
  /** Custom set identifier. Default `'emoji'`. */
  readonly id?: string | undefined
  /** Visible set label in multi-set mode. Default `'Emojis'`. */
  readonly label?: string | undefined
  /** Semantic icon shown in the set switcher. Default `'smile'`. */
  readonly icon?: IconName | undefined
  /** Optional custom or emojibase-normalized emoji list replacing the built-in offline catalog. */
  readonly items?: readonly EmojiPickerItem[] | undefined
  /** Restrict category tabs to this ordered subset of category ids. */
  readonly categories?: readonly EmojiCategoryId[] | undefined
  /** Localized category labels keyed by `EmojiCategoryId`. */
  readonly categoryLabels?: Readonly<Partial<Record<EmojiCategoryId, string>>> | undefined
  /** Hide emojis introduced after this Unicode version (e.g. `14`). */
  readonly emojiVersion?: number | undefined
  /** Custom item predicate (e.g. hide workplace-restricted items). */
  readonly filter?: ((item: EmojiPickerItem) => boolean) | undefined
  /** Extra custom items (such as team/workspace emojis) prepended in their categories. */
  readonly customItems?: readonly EmojiPickerItem[] | undefined
  /** Extra custom categories placed ahead of the built-in categories. */
  readonly customCategories?: readonly EmojiPickerCategory[] | undefined
  /** Enable the skin-tone selector for this set. Default `true`. */
  readonly supportsSkinTone?: boolean | undefined
  /** Override search placeholder while this set is active. */
  readonly searchPlaceholder?: string | undefined
  /** Override idle preview prompt while this set is active. */
  readonly emptyPreview?: string | undefined
}

/** Builds a configurable emoji `EmojiPickerSet` from built-in offline data or a custom/emojibase dataset. */
export function createEmojiSet(options: CreateEmojiSetOptions = {}): EmojiPickerSet {
  const baseItems = options.items ?? getBuiltinEmojis()
  const allowedCategories = options.categories ? new Set<string>(options.categories) : null
  const customCategories = options.customCategories ?? []
  const standardCategories = EMOJI_PICKER_CATEGORIES
    .filter((cat) => !allowedCategories || allowedCategories.has(cat.id))
    .map((cat) => ({
      id: cat.id,
      label: options.categoryLabels?.[cat.id] ?? cat.label,
      icon: cat.icon,
    }))
  const categories: EmojiPickerCategory[] = [...customCategories, ...standardCategories]
  const filteredBase = baseItems.filter((item) => {
    if (options.emojiVersion !== undefined && item.version !== undefined && item.version > options.emojiVersion) return false
    if (options.filter && !options.filter(item)) return false
    return true
  })
  const customItems = (options.customItems ?? []).filter((item) => !options.filter || options.filter(item))
  return {
    id: options.id ?? 'emoji',
    label: options.label ?? 'Emojis',
    icon: options.icon ?? 'smile',
    categories,
    items: [...customItems, ...filteredBase],
    supportsSkinTone: options.supportsSkinTone ?? true,
    supportsColor: false,
    searchPlaceholder: options.searchPlaceholder,
    emptyPreview: options.emptyPreview,
  }
}

function humanizeIconName(name: string): string {
  const spaced = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim()
  return spaced.length > 0 ? spaced[0]!.toUpperCase() + spaced.slice(1).toLowerCase() : name
}

function iconShortcode(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toLowerCase()
}

/** Options for `createIconSet`. */
export interface CreateIconSetOptions {
  /** Custom set identifier. Default `'icon'`. */
  readonly id?: string | undefined
  /** Visible set label in multi-set mode. Default `'Icons'`. */
  readonly label?: string | undefined
  /** Semantic icon shown in the set switcher. Default `'changeIcon'`. */
  readonly icon?: IconName | undefined
  /** Subset of Sigrid `IconName`s to include. Omit to expose all `ICON_NAMES`. */
  readonly names?: readonly IconName[] | undefined
  /** Restrict category tabs to this ordered subset of `IconCategory` ids. */
  readonly categories?: readonly IconCategory[] | undefined
  /** Language tag (`'it'`, `'it-IT'`, `'en'`, …) for choosing English vs Italian category headings. */
  readonly locale?: string | undefined
  /** Extra search keywords keyed by `IconName`. */
  readonly aliases?: Readonly<Partial<Record<IconName, readonly string[]>>> | undefined
  /** Custom item predicate. */
  readonly filter?: ((item: EmojiPickerItem) => boolean) | undefined
  /** Extra custom items appended/prepended into this icon set. */
  readonly customItems?: readonly EmojiPickerItem[] | undefined
  /** Extra custom categories placed ahead of the built-in icon categories. */
  readonly customCategories?: readonly EmojiPickerCategory[] | undefined
  /** Enable the footer icon-colour selector when `iconColors` is configured on `EmojiPicker`. Default `true`. */
  readonly supportsColor?: boolean | undefined
  /** Override search placeholder while this set is active. */
  readonly searchPlaceholder?: string | undefined
  /** Override idle preview prompt while this set is active. */
  readonly emptyPreview?: string | undefined
}

/**
 * Builds an `EmojiPickerSet` from Sigrid's semantic icon inventory (`ICON_NAMES` + `ICON_CATEGORIES`),
 * automatically rendering through whichever official icon pack the app selected in `<IconProvider>`.
 */
export function createIconSet(options: CreateIconSetOptions = {}): EmojiPickerSet {
  const isItalian = (options.locale ?? '').toLowerCase().startsWith('it')
  const allowedCategories = options.categories ? new Set<IconCategory>(options.categories) : null
  const customCategories = options.customCategories ?? []
  const builtCategories: EmojiPickerCategory[] = ICON_CATEGORIES
    .filter((cat) => !allowedCategories || allowedCategories.has(cat))
    .map((cat) => {
      const meta = ICON_CATEGORY_META[cat]
      return {
        id: cat,
        label: isItalian ? meta.labelIt : meta.label,
        icon: ICON_CATEGORY_ICONS[cat],
      }
    })
  const sourceNames = options.names ?? ICON_NAMES
  const builtItems: EmojiPickerItem[] = []
  for (const name of sourceNames) {
    if (!isIconName(name)) continue
    const cat = ICON_CATEGORY_OF[name]
    if (allowedCategories && !allowedCategories.has(cat)) continue
    const meta = ICON_CATEGORY_META[cat]
    const semantic = lookupSemanticTerms(name, true)
    const callerAliases = options.aliases?.[name] ?? []
    const item: EmojiPickerItem = {
      id: `icon:${name}`,
      kind: 'icon',
      value: name,
      iconName: name,
      label: humanizeIconName(name),
      category: cat,
      shortcode: iconShortcode(name),
      keywords: [...new Set([name.toLowerCase(), ...semantic, ...meta.terms, ...callerAliases])],
    }
    if (!options.filter || options.filter(item)) builtItems.push(item)
  }
  const customItems = (options.customItems ?? []).filter((item) => !options.filter || options.filter(item))
  return {
    id: options.id ?? 'icon',
    label: options.label ?? (isItalian ? 'Icone' : 'Icons'),
    icon: options.icon ?? 'changeIcon',
    categories: [...customCategories, ...builtCategories],
    items: [...customItems, ...builtItems],
    supportsSkinTone: false,
    supportsColor: options.supportsColor ?? true,
    searchPlaceholder: options.searchPlaceholder,
    emptyPreview: options.emptyPreview,
  }
}
