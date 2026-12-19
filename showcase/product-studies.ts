// Original interactive examples of workflows documented by the products below. All data is simulated.
import type { FlowStudy } from './flow-studies'
import { answer, byChoice, type Cell, type SpecimenTemplate } from './flow-responses'

type Study = Omit<FlowStudy, 'screens' | 'origin' | 'templates'> & { templates: SpecimenTemplate[] }
const daylight = { theme: 'lume', scheme: 'light', color: '#2160bd', harmony: 'analogous', tone: 'balanced', soundPack: 'felt', motion: 'calm' } as const
const paper = { theme: 'margin', scheme: 'light', color: '#10715c', harmony: 'complementary', tone: 'calm', soundPack: 'precision', motion: 'calm' } as const
const night = { theme: 'kinetic', scheme: 'dark', color: '#8566ed', harmony: 'analogous', tone: 'vivid', soundPack: 'chrono', motion: 'premium' } as const
const studio = { theme: 'ashfall', scheme: 'dark', color: '#e78353', harmony: 'monochromatic', tone: 'balanced', soundPack: 'precision', motion: 'calm' } as const

function review(title: string, value: Cell, label: string, ...rows: [Cell, Cell][]): SpecimenTemplate {
  return { kind: 'pass', title, subtitle: 'Local simulation. Nothing is sent.', rows: [[value, label], ...rows] }
}
const optional = (step: number) => answer(step, text => text.trim() || 'Skipped')

function workshop(level: number, interest: number) {
  if (level === 0) return interest === 0 ? 'Build a mug' : 'Pinch pots'
  return interest === 0 ? 'Glaze lab' : 'Wheel clinic'
}

export const productStudies: Study[] = [
  {
    id: 'flow-google-forms', reference: 'Google Forms', category: 'Work', platform: 'mobile', look: daylight,
    title: 'Route a survey by the first answer', flowType: 'Surveys & feedback',
    source: 'https://support.google.com/docs/answer/141062?hl=en',
    note: 'Google Forms directs respondents to different sections based on a choice. Switch workshop formats here to change the next question and the options in the summary.',
    templates: [
      { kind: 'choice', title: 'How did you attend?', subtitle: 'Workshop feedback', rows: [['In person'], ['Online']], cta: 'Continue to your section' },
      { branch: true, kind: 'choice', title: byChoice(1, 'What helped at the venue?', 'What helped online?'), rows: [[byChoice(1, 'Table groups', 'Live chat')], [byChoice(1, 'Room signs', 'Captions')], [byChoice(1, 'Printed guide', 'Replay')]], cta: 'Add a suggestion' },
      { kind: 'editor', title: 'One change for next time', subtitle: 'Optional comment about the workshop', rows: [['']], cta: 'Review answers' },
      review('Workshop response', answer(1), 'Attendance', ['Useful feature', answer(2)], ['Suggestion', optional(3)]),
    ],
  },
  {
    id: 'flow-telegram', reference: 'Telegram', category: 'Work', platform: 'mobile', look: night,
    title: 'Plan a group poll with multiple answers', flowType: 'Surveys & feedback',
    source: 'https://telegram.org/blog/polls-2-0-vmq',
    note: 'Telegram supports anonymous and visible votes as well as multiple answers. Check who can see your choices before voting in this sample group.',
    templates: [
      { kind: 'choice', title: 'Who can see each vote?', rows: [['Anonymous', 'Show totals only'], ['Visible', 'Group members see names']], cta: 'Draft a poll' },
      { kind: 'editor', title: 'Question for the group', subtitle: answer(1, v => v + ' voting'), rows: [['Which days work for a walk?']], cta: 'Preview as a voter' },
      { kind: 'check', title: optional(2), subtitle: byChoice(1, 'Choose any days. Names are hidden.', 'Choose any days. Your name is visible.'), rows: [['Thursday'], ['Friday'], ['Saturday']], initial: { checked: [0, 2] }, cta: 'Review vote' },
      review('Poll preview', answer(1), 'Voting', ['Question', optional(2)], ['Selected days', optional(3)]),
    ],
  },
  {
    id: 'flow-contentsquare', reference: 'Contentsquare', category: 'Shop & order', platform: 'mobile', look: paper,
    title: 'Give feedback without leaving checkout', flowType: 'Surveys & feedback',
    source: 'https://contentsquare.com/guides/user-feedback/',
    note: 'The feedback widget guide describes a rating, a comment and an optional screenshot. This prototype lets a shopper control which example details are included.',
    templates: [
      { kind: 'choice', title: 'Was delivery clear?', subtitle: 'Optional checkout feedback', rows: [['No'], ['Partly'], ['Yes']], cta: 'Explain your answer' },
      { branch: true, kind: 'editor', title: byChoice(1, 'What was missing?', 'What could be clearer?', 'What worked well?'), subtitle: 'Optional. Leave out personal details.', rows: [['']], cta: 'Choose context' },
      { kind: 'choice', title: 'Include a sample image?', subtitle: 'The example contains delivery options only.', rows: [['Text only'], ['With image', 'Sample options']], cta: 'Review feedback' },
      review('Feedback preview', answer(1), 'Delivery was clear', ['Comment', optional(2)], ['Context', answer(3)]),
    ],
  },
  {
    id: 'flow-surveymonkey', reference: 'SurveyMonkey', category: 'Work', platform: 'desktop', look: studio,
    title: 'Follow a recommendation score with a reason', flowType: 'Surveys & feedback',
    source: 'https://www.surveymonkey.com/learn/customer-feedback/net-promoter-score/',
    note: 'SurveyMonkey documents the 0–10 recommendation question and a follow-up asking why. A single answer is an individual rating. An NPS requires a group of responses.',
    templates: [
      { kind: 'choice', title: 'Would you recommend this course?', subtitle: '0 · Not at all likely     10 · Extremely likely', rows: Array.from({ length: 11 }, (_, i) => [String(i)]), initial: { picked: 7 }, slider: { label: 'Likelihood to recommend', min: 0, max: 10, unit: '/ 10', initial: 7 }, cta: 'Explain rating' },
      { kind: 'editor', title: 'What led to that score?', subtitle: answer(1, s => 'You chose ' + s + ' out of 10. Add a reason if you like.'), rows: [['']], cta: 'Choose a follow-up' },
      { kind: 'choice', title: 'May the team follow up?', rows: [['No contact'], ['Ask me later']], cta: 'Review response' },
      review('Course feedback', answer(1, v => v + '/10'), 'Your rating', ['Reason', optional(2)], ['Follow-up', answer(3)]),
    ],
  },
  {
    id: 'flow-slack', reference: 'Slack', category: 'Work', platform: 'desktop', look: night,
    title: 'Start a workspace before inviting teammates', flowType: 'Onboarding & permissions',
    source: 'https://slack.com/help/articles/206845317-Create-a-Slack-workspace',
    note: 'Slack describes sign-in options, workspace creation and inviting coworkers. This simulation skips real verification. Compare preparing an invitation now with saving it for later.',
    templates: [
      { kind: 'choice', title: 'Choose a sign-in method', subtitle: 'Demo account only', rows: [['Work email'], ['Google'], ['Apple']], cta: 'Use demo account' },
      { kind: 'editor', title: 'Name the workspace', subtitle: answer(1, v => v + ' selected for this demo'), rows: [['Book club']], cta: 'Plan invitations' },
      { kind: 'choice', title: 'When should people join?', subtitle: optional(2), rows: [['Invite later'], ['Prepare a link']], cta: 'Review workspace' },
      review('Workspace draft', optional(2), 'Workspace', ['Sign-in', answer(1)], ['Invitations', answer(3)]),
    ],
  },
  {
    id: 'flow-stripe-connect', reference: 'Stripe Connect', category: 'Money', platform: 'desktop', look: daylight,
    title: 'Compare upfront and gradual seller onboarding', flowType: 'Onboarding & permissions',
    source: 'https://docs.stripe.com/connect/hosted-onboarding',
    note: 'Stripe lets a platform decide whether to collect current or eventual requirements. Try both settings as the platform designer. The example checklist is illustrative.',
    templates: [
      { kind: 'choice', title: 'When should sellers provide details?', rows: [['Gradually', 'Only what is due'], ['Upfront', 'Include future needs']], cta: 'Preview seller steps' },
      { branch: true, kind: 'check', title: 'Sample seller checklist', subtitle: byChoice(1, 'Start with the immediate requirements.', 'Prepare all details in one visit.'), rows: [['Business profile'], ['Representative'], [byChoice(1, 'Review next steps', 'Additional documents')]], initial: { checked: [0] }, cta: 'Review timing' },
      { kind: 'choice', title: 'When should we check back?', subtitle: byChoice(1, 'A later requirement may mean a return visit.', 'More work now can reduce later requests.'), rows: [['Tomorrow'], ['Next week']], cta: 'Preview handoff' },
      review('Seller handoff', answer(1), 'Collection', ['Reviewed', optional(2)], ['Check back', answer(3)]),
    ],
  },
  {
    id: 'flow-apple-setup', reference: 'Apple Quick Start', category: 'Work', platform: 'mobile', look: paper,
    title: 'Choose assisted or manual device setup', flowType: 'Onboarding & permissions',
    source: 'https://support.apple.com/en-us/105132',
    note: 'Apple offers Quick Start with a nearby device and a manual alternative. Try each path to see different prerequisites before setup.',
    templates: [
      { kind: 'choice', title: 'Is your old device nearby?', rows: [['Nearby', 'Quick Start'], ['Unavailable', 'Manual setup']], cta: 'Check requirements' },
      { branch: true, kind: 'check', title: byChoice(1, 'Prepare both devices', 'Prepare one device'), rows: [[byChoice(1, 'Bluetooth enabled', 'Network available')], [byChoice(1, 'Devices side by side', 'Language selected')]], cta: 'Set appearance' },
      { kind: 'choice', title: 'Preferred display size', rows: [['Default'], ['Larger']], cta: 'Review setup' },
      review('Setup plan', byChoice(1, 'Assisted', 'Manual'), 'Path', ['Ready', optional(2)], ['Display', answer(3)]),
    ],
  },
  {
    id: 'flow-github-start', reference: 'GitHub', category: 'Developer tools', platform: 'desktop', look: studio,
    title: 'Learn by proposing a first change', flowType: 'Onboarding & permissions',
    source: 'https://docs.github.com/en/get-started/using-github/hello-world',
    note: 'GitHub teaches its workflow in a practice repository. This guided exercise shows the branch and destination before a simulated pull request.',
    templates: [
      { kind: 'choice', title: 'Pick a practice branch', rows: [['welcome'], ['readme-edit']], cta: 'Write a change' },
      { kind: 'editor', title: 'Edit README', subtitle: answer(1, v => 'Editing on ' + v), rows: [['Welcome to the workshop.']], cta: 'Describe the change' },
      { kind: 'editor', title: 'Commit message', rows: [['Add a welcome line']], cta: 'Preview pull request' },
      review('First pull request', answer(1), 'From branch', ['Into', 'main'], ['Change', optional(2)], ['Commit', optional(3)]),
    ],
  },
  {
    id: 'flow-firefox', reference: 'Firefox', category: 'Work', platform: 'desktop', look: daylight,
    title: 'Import only selected browser data', flowType: 'Setup & migration',
    source: 'https://support.mozilla.org/en-US/kb/import-data-another-browser',
    note: 'The Firefox import wizard separates browser, profile and data selection. Try moving only bookmarks from one sample profile.',
    templates: [
      { kind: 'choice', title: 'Choose a source browser', rows: [['Chrome'], ['Edge']], cta: 'Select profile' },
      { branch: true, kind: 'choice', title: answer(1, v => 'Choose a ' + v + ' profile'), rows: [['Personal'], ['Work']], cta: 'Choose data' },
      { branch: true, kind: 'check', title: 'What should move?', subtitle: answer(2, v => v + ' profile'), rows: [['Bookmarks'], ['History'], ['Saved logins']], initial: { checked: [0] }, cta: 'Preview import' },
      review('Browser import', answer(1), 'Source', ['Profile', answer(2)], ['Included', optional(3)]),
    ],
  },
  {
    id: 'flow-github-import', reference: 'GitHub Importer', category: 'Developer tools', platform: 'desktop', look: studio,
    title: 'Review visibility before a repository import', flowType: 'Setup & migration',
    source: 'https://docs.github.com/en/migrations/importing-source-code/using-github-importer/importing-a-repository-with-github-importer',
    note: 'GitHub Importer asks for the source, destination and visibility. Switch to a public destination and inspect the exposure warning before the simulated import.',
    templates: [
      { kind: 'list', title: 'Sample source repository', rows: [['atlas', 'Maps'], ['kiln', 'Tools']], cta: 'Choose owner' },
      { kind: 'choice', title: 'Destination owner', subtitle: answer(1, v => 'Importing ' + v), rows: [['Personal'], ['Studio']], cta: 'Check access' },
      { kind: 'choice', title: 'Repository visibility', rows: [['Private', 'Invited users'], ['Public', 'Anyone on the web']], cta: 'Review access' },
      review('Import preview', answer(3), 'Visibility', ['Destination', a => a[1]!.value + '/' + a[0]!.value], ['Access', byChoice(3, 'Invited users only', 'Anyone can read the code')]),
    ],
  },
  {
    id: 'flow-wordpress', reference: 'WordPress', category: 'Plan & write', platform: 'desktop', look: paper,
    title: 'Map authors when moving a publication', flowType: 'Setup & migration',
    source: 'https://developer.wordpress.org/advanced-administration/wordpress/import/',
    note: 'The WordPress importer lets editors match imported authors to existing users or create users. Check both credits before applying the example mapping.',
    templates: [
      { kind: 'list', title: 'Choose a sample export', rows: [['Dispatches.xml', '12 stories'], ['Essays.xml', '6 stories']], cta: 'Map first author' },
      { kind: 'choice', title: 'Credit for Ada', subtitle: answer(1), rows: [['Ada', 'New author'], ['Editors', 'Existing team']], cta: 'Map second author' },
      { kind: 'choice', title: 'Credit for Lin', rows: [['Lin', 'New author'], ['Editors', 'Existing team']], cta: 'Review credits' },
      review('Byline preview', byChoice(1, '12', '6'), 'Stories', ['Ada maps to', answer(2)], ['Lin maps to', answer(3)]),
    ],
  },
  {
    id: 'flow-move-ios', reference: 'Move to iOS', category: 'Work', platform: 'mobile', look: night,
    title: 'Plan a transfer between two phones', flowType: 'Setup & migration',
    source: 'https://support.apple.com/en-us/118670',
    note: 'Move to iOS guides users through pairing, content selection and transfer. This example uses a sample connection and shows when both devices must stay nearby.',
    templates: [
      { kind: 'choice', title: 'Connect the devices', rows: [['Wireless'], ['USB-C cable']], cta: 'Preview pairing' },
      { kind: 'choice', title: 'Pair the sample phones', subtitle: byChoice(1, 'Use the temporary network.', 'Keep the cable attached.'), rows: [['Phone to phone'], ['Phone to tablet']], cta: 'Choose content' },
      { kind: 'check', title: 'Which content should move?', rows: [['Contacts'], ['Photos'], ['Calendars']], initial: { checked: [0, 2] }, cta: 'Review transfer' },
      review('Transfer checklist', answer(1), 'Connection', ['Content', optional(3)], ['Devices', answer(2)]),
    ],
  },
  {
    id: 'flow-typeform', reference: 'Typeform', category: 'Shop & order', platform: 'mobile', look: night,
    title: 'Personalize a recommendation with branching questions', flowType: 'Surveys & feedback',
    source: 'https://help.typeform.com/hc/en-us/articles/360029116392-What-is-branching-logic',
    note: 'Typeform can show a different ending for each path. This example asks one relevant follow-up question and recommends a different workshop for each combination.',
    templates: [
      { kind: 'choice', title: 'Have you made pottery before?', rows: [['First time'], ['Experienced']], cta: 'Find a class' },
      { branch: true, kind: 'choice', title: byChoice(1, 'What would you like to make?', 'Which skill do you want to refine?'), rows: [[byChoice(1, 'A mug', 'Glazing')], [byChoice(1, 'A bowl', 'Throwing')]], cta: 'See recommendation' },
      { kind: 'choice', title: a => workshop(a[0]!.picked, a[1]!.picked), subtitle: 'Suggested workshop. Pick a time of day.', rows: [['Morning'], ['Afternoon']], cta: 'Review match' },
      review('Workshop match', a => workshop(a[0]!.picked, a[1]!.picked), 'Class', ['Time', answer(3)], ['Experience', answer(1)], ['Interest', answer(2)]),
    ],
  },
  {
    id: 'flow-slack-poll', reference: 'Slack', category: 'Work', platform: 'desktop', look: daylight,
    title: 'Run a visible vote with emoji reactions', flowType: 'Surveys & feedback',
    source: 'https://slack.com/help/articles/229002507-Conversations--Create-a-poll-in-Slack',
    note: 'Slack suggests mapping options to reactions and adding the first reaction for each. Compare this public group decision with the anonymous voting option in the Telegram study.',
    templates: [
      { kind: 'choice', title: 'Where should the vote appear?', rows: [['Design team'], ['All hands']], cta: 'Write a question' },
      { kind: 'editor', title: 'Ask the channel', subtitle: answer(1), rows: [['Which activity should we plan?']], cta: 'Map reactions' },
      { kind: 'check', title: 'Add starting reactions', subtitle: 'Voters and reactions are visible to the channel.', rows: [['Tree · Park walk'], ['Bike · Cycle ride'], ['Book · Reading club']], initial: { checked: [0, 1] }, cta: 'Check audience' },
      review('Message preview', answer(1), 'Audience', ['Question', optional(2)], ['Reactions', optional(3)]),
    ],
  },
  {
    id: 'flow-google-quiz', reference: 'Google Forms', category: 'Read & learn', platform: 'desktop', look: paper,
    title: 'Explain a quiz answer before the next attempt', flowType: 'Read & annotate',
    source: 'https://support.google.com/docs/answer/7032287?hl=en',
    note: 'Google Forms supports answer keys, points and written feedback. Try an incorrect answer to see an explanation before revising it.',
    templates: [
      { kind: 'choice', title: 'Which shape has three sides?', rows: [['Square'], ['Triangle'], ['Circle']], cta: 'Check answer' },
      { kind: 'ledger', title: 'Answer feedback', subtitle: byChoice(1, 'A square has four sides.', 'Exactly three straight sides.', 'A circle has no straight sides.'), rows: [['Points', byChoice(1, '0/1', '1/1', '0/1')], ['Your answer', answer(1)], ['Answer key', 'Triangle']], cta: 'Reflect' },
      { kind: 'editor', title: 'How would you recognize it?', subtitle: 'Optional study note', rows: [['']], cta: 'Review attempt' },
      review('Practice result', byChoice(1, '0/1', '1/1', '0/1'), 'Points', ['Answer', answer(1)], ['Your note', optional(3)]),
    ],
  },
  {
    id: 'flow-google-maps', reference: 'Google Maps', category: 'Travel & places', platform: 'mobile', look: daylight,
    title: 'Update a public review after another visit', flowType: 'Capture & create',
    source: 'https://support.google.com/maps/answer/6230175?hl=en',
    note: 'Google Maps lets authors edit public ratings and reviews. The sample highlights the audience and the date change before confirming the edit.',
    templates: [
      { kind: 'list', title: 'Your sample reviews', rows: [['City garden', '3 stars'], ['Waterfront trail', '4 stars']], cta: 'Edit rating' },
      { branch: true, kind: 'choice', title: 'Rate your latest visit', subtitle: answer(1), rows: [['1'], ['2'], ['3'], ['4'], ['5']], initial: { picked: 3 }, cta: 'Edit public text' },
      { branch: true, kind: 'editor', title: 'What changed?', subtitle: 'Public review preview. Use fictional details.', rows: [['The new entrance is easier to find.']], cta: 'Review changes' },
      review('Public review preview', answer(2, n => n + '/5'), 'New rating', ['Place', answer(1)], ['Review', optional(3)], ['Post date', 'Updated today']),
    ],
  },
  {
    id: 'flow-github-recovery', reference: 'GitHub', category: 'Developer tools', platform: 'desktop', look: studio,
    title: 'Check recovery options during two-factor setup', flowType: 'Setup & migration',
    source: 'https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication',
    note: 'GitHub includes saving recovery codes in two-factor setup. This exercise asks how to prepare for losing a phone. It never requests a code or changes an account.',
    templates: [
      { kind: 'choice', title: 'Choose a second factor', rows: [['Authenticator app'], ['Text message']], cta: 'Consider recovery' },
      { kind: 'choice', title: 'How will you keep recovery codes?', subtitle: 'No codes are generated in this exercise.', rows: [['Password manager'], ['Secure printout']], cta: 'Check the backup' },
      { kind: 'check', title: 'Could you recover without this phone?', subtitle: answer(2), rows: [['Stored securely'], ['Accessible independently']], cta: 'Review plan' },
      review('Recovery plan', answer(1), 'Second factor', ['Storage', answer(2)], ['Checked', optional(3)]),
    ],
  },
]
