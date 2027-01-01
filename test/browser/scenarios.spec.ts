// Each exercise has an observable interaction, a verifiable outcome and a stable deep link.
import { test, expect, type Locator, type Page } from 'playwright/test'

// Each deep link starts in its own browser context and can run on any CI shard.
test.describe.configure({ mode: 'parallel' })

function exercise(page: Page, panel: Locator) {
  return {
    reload: () => page.reload(),
    disabled: (name: string) => expect(panel.getByRole('button', { name, exact: true })).toBeDisabled(),
    comboFocus: (name: string) => expect(panel.getByRole('combobox', { name, exact: true })).toBeFocused(),
    preview: (label: string) => panel.getByText(label, { exact: true }),
    dark: () => page.getByRole('button', { name: 'Dark mode', exact: true }).click(),
    absent: (name: string) => expect(panel.getByRole('button', { name, exact: true })).toHaveCount(0),
    enter: (name: string) => panel.getByRole('button', { name, exact: true }).press('Enter'),
    switch: (name: string) => panel.getByRole('switch', { name, exact: true }),
    click: (name: string) => panel.getByRole('button', { name, exact: true }).click(),
    toggle: (name: string) => panel.getByText(name, { exact: true }).click(),
    fill: (name: string, value: string) => panel.getByLabel(name, { exact: true }).fill(value),
    press: (name: string, key: string) => panel.getByRole('slider', { name, exact: true }).press(key),
    async choose(name: string, option: string) {
      const box = panel.getByRole('combobox', { name, exact: true })
      await box.click()
      await page.getByRole('option', { name: option, exact: true }).click()
      // The focus goes back to the field a frame after the list closes. A key pressed before it would land on the field.
      await expect(box).toBeFocused()
    },
    has: (text: string) => expect(panel).toContainText(text),
    value: (name: string, text: string) => expect(panel.getByLabel(name, { exact: true })).toHaveValue(text),
  }
}

type Actions = ReturnType<typeof exercise>
const checks: [string, (ui: Actions) => Promise<void>][] = [
  [
    '001',
    async (ui) => {
      await ui.click('Send a new code')
      await ui.fill('Demo code', '305812')
      await ui.click('Continue to Trip notes')
      await ui.has('Trip notes reopened')
    },
  ],
  [
    '002',
    async (ui) => {
      await ui.click('Request another link')
      await ui.click('Open sample link')
      await ui.has('Link verified')
    },
  ],
  [
    '003',
    async (ui) => {
      await ui.fill('Draft', 'New note')
      await ui.click('Expire session')
      await ui.click('Sign back in')
      await ui.value('Draft', 'New note')
    },
  ],
  [
    '004',
    async (ui) => {
      await ui.fill('Email address', '@')
      await ui.disabled('Use demo password')
      await ui.fill('Email address', 'jo@example.test')
      await ui.click('Use an email link')
      await ui.click('Prepare sign-in link')
      await ui.has('prepared for jo@example.test')
    },
  ],
  [
    '005',
    async (ui) => {
      await ui.choose('Invitation', 'Archive Lab')
      await ui.click('Accept invitation')
      await ui.has('Joined Archive Lab')
    },
  ],
  [
    '006',
    async (ui) => {
      await ui.fill('Email', 'lea@@shop')
      await ui.disabled('Create account')
      await ui.fill('Email', 'andrea@example.test')
      await ui.click('Recover existing account')
      await ui.has('Account recovery started')
    },
  ],
  [
    '007',
    async (ui) => {
      await ui.choose('Country', 'United States')
      await ui.fill('State (required)', 'CA')
      await ui.click('Save details')
      await ui.has('United States CA +1')
    },
  ],
  [
    '008',
    async (ui) => {
      await ui.click('Choose another photo')
      await ui.click('Cancel crop')
      await ui.has('Choose another photo')
    },
  ],
  [
    '009',
    async (ui) => {
      await ui.toggle('View as visitor')
      await ui.has('Public preview')
    },
  ],
  [
    '010',
    async (ui) => {
      await ui.click('Confirm deletion')
      await ui.has('Demo account removed')
    },
  ],
  [
    '011',
    async (ui) => {
      await ui.click('Enable sensor')
      await ui.has('Manual steps0')
      await ui.has('Total450')
      await ui.click('Restart')
      await ui.click('Enter steps manually')
      await ui.fill('Steps today', '-850')
      await ui.disabled('Save count')
      await ui.absent('Enable sensor')
      await ui.fill('Steps today', '3.5')
      await ui.disabled('Save count')
      await ui.click('Discard changes')
      await ui.click('Enter steps manually')
      await ui.value('Steps today', '1250')
      await ui.click('Save count')
      await ui.click('Enable sensor')
      await ui.has('1700')
    },
  ],
  [
    '012',
    async (ui) => {
      await ui.press('Monthly target', 'End')
      await ui.click('Leave demo mode')
      await ui.has('€3500.00')
    },
  ],
  [
    '013',
    async (ui) => {
      await ui.choose('Your role', 'Developer')
      await ui.enter('Continue setup')
      await ui.comboFocus('Team size')
      await ui.choose('Team size', '11+')
      await ui.click('Pause setup')
      await ui.reload()
      await ui.has('Developer')
      await ui.enter('Resume setup')
      await ui.comboFocus('Team size')
      await ui.click('Finish setup')
      await ui.has('Workspace ready · 11+')
      await ui.reload()
      await ui.has('Your role')
    },
  ],
  [
    '014',
    async (ui) => {
      await ui.click('Create reminder')
      await ui.click('Not now')
      await ui.click('Create reminder')
      await ui.has('Alerts · Deferred')
    },
  ],
  [
    '015',
    async (ui) => {
      await ui.toggle('azores')
      await ui.has('faroe, azores')
    },
  ],
  [
    '016',
    async (ui) => {
      await ui.fill('Which design tool?', 'Ink')
      await ui.toggle('Developer role')
      await ui.has('Which language?')
    },
  ],
  [
    '017',
    async (ui) => {
      await ui.toggle('Wed')
      await ui.has('2027-01-06')
    },
  ],
  [
    '018',
    async (ui) => {
      await ui.click('Try a lesson first')
      await ui.click('Finish lesson')
      await ui.click('Take the deferred quiz')
      await ui.choose('A ticket', 'Un biglietto')
      await ui.has('Ready for unit two')
    },
  ],
  [
    '019',
    async (ui) => {
      await ui.toggle('Mask personal details')
      await ui.click('Simulate first request')
      await ui.has('[person] · [email]')
    },
  ],
  [
    '020',
    async (ui) => {
      await ui.press('Intensity', 'End')
      await ui.click('Schedule workout')
      await ui.has('Scheduled · 20 minutes')
    },
  ],
  [
    '021',
    async (ui) => {
      await ui.click('Remove inland filter')
      await ui.has('Fjord walk')
    },
  ],
  [
    '022',
    async (ui) => {
      await ui.choose('Task list', 'Tomorrow')
      await ui.click('Retry weather only')
      await ui.has('Send tickets')
    },
  ],
  [
    '023',
    async (ui) => {
      await ui.toggle('Fahrenheit')
      await ui.click('Show values now')
      await ui.has('68°F')
    },
  ],
  [
    '024',
    async (ui) => {
      await ui.toggle('Up to 20 minutes')
      await ui.click('Show 2 trips')
      await ui.has('Applied · 8 / 17 min')
    },
  ],
  [
    '025',
    async (ui) => {
      await ui.click('Open · North route')
      await ui.click('Create note · North')
      await ui.has('New blank note · North')
    },
  ],
  [
    '026',
    async (ui) => {
      await ui.click('Search Museums')
      await ui.click('Forget Museums')
      await ui.has('Suggestions · Museums nearby')
    },
  ],
  [
    '027',
    async (ui) => {
      await ui.click('Move Messages up')
      await ui.has('First widget · Messages')
    },
  ],
  [
    '028',
    async (ui) => {
      await ui.click('Clear selected history')
      await ui.has('0 entries selected')
      await ui.click('Undo clearing history')
      await ui.has('2 entries selected')
      await ui.has('10 min · Park')
    },
  ],
  [
    '029',
    async (ui) => {
      await ui.click('Remove Blue room')
      await ui.click('Undo removal')
      await ui.has('2. Blue room')
    },
  ],
  [
    '030',
    async (ui) => {
      await ui.click('Move bookmark')
      await ui.click('Keep one copy')
      await ui.has('Reading')
    },
  ],
  [
    '031',
    async (ui) => {
      await ui.click('Unread · Meeting')
      await ui.click('Return to alerts')
      await ui.has('2 unread')
    },
  ],
  [
    '032',
    async (ui) => {
      await ui.toggle('News by email')
      await ui.has('News · Phone')
    },
  ],
  [
    '033',
    async (ui) => {
      await ui.click('Review consent')
      await ui.click('Stop sharing')
      await ui.has('Sharing revoked')
    },
  ],
  [
    '034',
    async (ui) => {
      await ui.click('Open Sound effects')
      await ui.has('Audio')
      await expect(ui.switch('Sound effects')).toBeFocused()
      await ui.switch('Sound effects').press('Space')
      await expect(ui.switch('Sound effects')).not.toBeChecked()
      await ui.fill('Search settings', 'Email')
      await ui.click('Open Email alerts')
      await expect(ui.switch('Email alerts')).toBeChecked()
    },
  ],
  [
    '035',
    async (ui) => {
      await ui.dark()
      await expect(ui.preview('Preview · Light')).toHaveAttribute('data-scheme', 'light')
      await ui.choose('Appearance', 'System')
      await expect(ui.preview('Preview · Dark')).toHaveAttribute('data-scheme', 'dark')
      await ui.has('Active scheme · Dark')
    },
  ],
  [
    '036',
    async (ui) => {
      await ui.choose('Widget size', 'Large')
      await ui.has('All details visible')
    },
  ],
  [
    '037',
    async (ui) => {
      await ui.toggle('Hide Travel')
      await ui.has('Feed · Music / Food')
    },
  ],
  [
    '038',
    async (ui) => {
      await ui.click('Start break')
      await ui.has('Blocking resumes at 14:35')
    },
  ],
  [
    '039',
    async (ui) => {
      await ui.click('Reset selected groups')
      await ui.has('Preferences updated')
    },
  ],
  [
    '040',
    async (ui) => {
      const sample = ui.preview('International telecommunications allowance')
      const fontSize = () => sample.evaluate(el => parseFloat(getComputedStyle(el).fontSize))
      const base = await fontSize()
      await ui.press('Reading size', 'End')
      await ui.has('200%')
      await expect.poll(fontSize).toBeCloseTo(base * 2)
      expect(await sample.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
    },
  ],
  [
    '041',
    async (ui) => {
      await ui.click('Rescan page 2')
      await ui.click('Export reviewed pages')
      await ui.has('Total €48')
    },
  ],
  [
    '042',
    async (ui) => {
      await ui.click('Keep both files')
      await ui.click('Retry Notes.pdf only')
      await ui.has('3 files imported')
    },
  ],
  [
    '043',
    async (ui) => {
      await ui.toggle('Use revised date · 14 May')
      await ui.click('Merge selected revisions')
      await ui.has('Merged · 14 May · €240')
    },
  ],
  [
    '044',
    async (ui) => {
      await ui.click('Start export')
      await ui.click('Resume export')
      await ui.has('Manuscript.pdf saved to Drive')
    },
  ],
  [
    '045',
    async (ui) => {
      await ui.click('Move to Archive')
      await ui.click('Rename to Map 2.pdf and move')
      await ui.click('Undo move')
      await ui.has('Inbox')
    },
  ],
  [
    '046',
    async (ui) => {
      await ui.fill('Uncertain digit', '8')
      await ui.click('Verify digit')
      await ui.has('Number verified · 491842')
    },
  ],
  [
    '047',
    async (ui) => {
      await ui.press('Zoom', 'Home')
      await ui.click('Retake photo')
      await ui.has('All edges visible')
    },
  ],
  [
    '048',
    async (ui) => {
      await ui.toggle('Search manually')
      await ui.fill('Object name', 'bridge')
      await ui.click('Bridge')
      await ui.has('Identified · Bridge')
    },
  ],
  [
    '049',
    async (ui) => {
      await ui.click('Replace back only')
      await ui.has('Both sides verified')
    },
  ],
  [
    '050',
    async (ui) => {
      await ui.choose('Phone', '555 0162')
      await ui.click('Merge contacts')
      await ui.has('555 0162')
    },
  ],
  [
    '051',
    async (ui) => {
      await ui.click('Create link')
      await ui.click('Revoke link')
      await ui.click('Test link')
      await ui.has('Access denied')
    },
  ],
  [
    '052',
    async (ui) => {
      await ui.choose('New time on Monday 11', '11:30')
      await ui.click('Move this occurrence')
      await ui.has('Only Monday 11 changed')
    },
  ],
  [
    '053',
    async (ui) => {
      await ui.click('Move to In progress')
      await ui.choose('Owner', 'Aya')
      await ui.click('Move to In progress')
      await ui.has('In progress')
    },
  ],
  [
    '054',
    async (ui) => {
      await ui.click('Send message')
      await ui.toggle('Online')
      await ui.click('Retry same message')
      await ui.has('Delivered · 1 message')
    },
  ],
  [
    '055',
    async (ui) => {
      await ui.choose('Snooze until', '14:00')
      await ui.click('Snooze once')
      await ui.has('14:00')
    },
  ],
  [
    '056',
    async (ui) => {
      await ui.click('Move Pack up')
      await ui.click('Save tasks')
      await ui.has('Tickets → Pack → Check dates')
    },
  ],
  [
    '057',
    async (ui) => {
      await ui.choose('Transfer ownership', 'Ana')
      await ui.click('Leave group')
      await ui.has('Ana remains an administrator')
    },
  ],
  [
    '058',
    async (ui) => {
      await ui.click('Request access')
      await ui.click('Withdraw request')
      await ui.has('Request withdrawn')
    },
  ],
  [
    '059',
    async (ui) => {
      await ui.choose('Preview screen', 'Library')
      await ui.click('Restore previous version')
      await ui.has('Original restored')
    },
  ],
  [
    '060',
    async (ui) => {
      await ui.toggle('Attach diagnostics')
      await ui.click('Confirm report')
      await ui.has('Export · E42 · page 2')
    },
  ],
  [
    '061',
    async (ui) => {
      await ui.choose('Delivery option', 'Collect at North station')
      await ui.click('Reschedule delivery')
      await ui.has('Rescheduled · Collect at North station')
    },
  ],
  [
    '062',
    async (ui) => {
      await ui.click('Accept 2 shelves')
      await ui.has('Cart updated · €50.00')
    },
  ],
  [
    '063',
    async (ui) => {
      await ui.choose('Address', 'Studio')
      await ui.click('Update address')
      await ui.has('Current order · Studio')
    },
  ],
  [
    '064',
    async (ui) => {
      await ui.click('Enter manually')
      await ui.fill('House number', '14')
      await ui.click('Use address')
      await ui.has('Via Nuova · 14 · Milan')
    },
  ],
  [
    '065',
    async (ui) => {
      await ui.toggle('Oat milk · +€0.80')
      await ui.click('Confirm price €4.80')
      await ui.has('Confirmed · €4.80')
    },
  ],
  [
    '066',
    async (ui) => {
      await ui.click('Remove weight limit')
      await ui.has('Rain boot')
    },
  ],
  [
    '067',
    async (ui) => {
      await ui.click('Try sand in the same size')
      await ui.has('Sand · M in stock')
    },
  ],
  [
    '068',
    async (ui) => {
      await ui.click('Add item · €18')
      await ui.click('Apply SAVE5')
      await ui.has('€49.00')
    },
  ],
  [
    '069',
    async (ui) => {
      await ui.click('Open original receipt')
      await ui.has('R-081')
      await ui.fill('Purchase date', '2027-01-12')
      await ui.click('Open original receipt')
      await ui.has('R-122')
    },
  ],
  [
    '070',
    async (ui) => {
      await ui.click('Convert points')
      await ui.has('Points redeemed')
    },
  ],
  [
    '071',
    async (ui) => {
      await ui.choose('Simulated bank response', 'Pending')
      await ui.click('Check charge status')
      await ui.absent('Retry once')
      await ui.choose('Simulated bank response', 'Failed')
      await ui.click('Check charge status')
      await ui.click('Retry once')
      await ui.has('Payment received')
      await ui.absent('Retry once')
      await ui.click('Restart')
      await ui.choose('Simulated bank response', 'Paid')
      await ui.click('Check charge status')
      await ui.absent('Retry once')
      await ui.has('Payment received')
    },
  ],
  [
    '072',
    async (ui) => {
      await ui.toggle('Also update renewals')
      await ui.click('Replace payment method')
      await ui.has('Card ending 0120')
    },
  ],
  [
    '073',
    async (ui) => {
      await ui.click('Balance meals')
      await ui.click('Save split')
      await ui.has('Allocated €25.01')
    },
  ],
  [
    '074',
    async (ui) => {
      await ui.press('Transfer to food', 'End')
      await ui.click('Apply transfer')
      await ui.has('€800.00')
    },
  ],
  [
    '075',
    async (ui) => {
      await ui.choose('Period', 'Week 2')
      await ui.click('Inspect peak · 112')
      await ui.has('112 trades')
    },
  ],
  [
    '076',
    async (ui) => {
      await ui.click('Release hold')
      await ui.has('€500.00')
    },
  ],
  [
    '077',
    async (ui) => {
      await ui.choose('Credits', '500')
      await ui.click('Buy sample bundle')
      await ui.has('520')
    },
  ],
  [
    '078',
    async (ui) => {
      await ui.click('Save unfinished job')
      await ui.click('Simulate daily reset')
      await ui.click('Resume saved job')
      await ui.has('Job resumed')
    },
  ],
  [
    '079',
    async (ui) => {
      await ui.fill('Recipient', '@')
      await ui.disabled('Review gift')
      await ui.fill('Recipient', 'jo@example.test')
      await ui.click('Review gift')
      await ui.click('Edit gift')
      await ui.fill('Recipient', 'tom@example.test')
      await ui.click('Review gift')
      await ui.click('Confirm gift')
      await ui.has('tom@example.test')
    },
  ],
  [
    '080',
    async (ui) => {
      await ui.click('Revoke pending invitation')
      await ui.click('Assign seat to Alex')
      await ui.has('Alex joined')
    },
  ],
  [
    '081',
    async (ui) => {
      await ui.choose('Store account', 'Different account')
      await ui.click('Restore purchases')
      await ui.has('Sign in to the original store account')
    },
  ],
  [
    '082',
    async (ui) => {
      await ui.click('Cancel subscription')
      await ui.click('Confirm cancellation')
      await ui.has('Cancelled · Read through 31 March')
    },
  ],
  [
    '083',
    async (ui) => {
      await ui.click('Start sample trial')
      await ui.has('2027-02-04')
    },
  ],
  [
    '084',
    async (ui) => {
      await ui.click('Confirm downgrade')
      await ui.has('No files deleted')
    },
  ],
  [
    '085',
    async (ui) => {
      await ui.click('End trial')
      await ui.click('Read · Island guide')
      await ui.has('The ferry leaves')
    },
  ],
  [
    '086',
    async (ui) => {
      await ui.fill('Resume on', '2027-06-02')
      await ui.click('Pause renewal')
      await ui.has('Renewals paused until 2027-06-02')
    },
  ],
  [
    '087',
    async (ui) => {
      await ui.toggle('Compare per month')
      await ui.has('Monthly equivalent')
    },
  ],
  [
    '088',
    async (ui) => {
      await ui.click('Manage this renewal')
      await ui.toggle('Automatic renewal')
      await ui.click('Return to alerts')
      await ui.has('Renewal off')
    },
  ],
  [
    '089',
    async (ui) => {
      await ui.choose('New billing', 'Annual')
      await ui.click('Accept rate and restart')
      await ui.has('€90 per year')
    },
  ],
  [
    '090',
    async (ui) => {
      await ui.click('Export high-resolution PDF')
      await ui.click('Export standard PDF for free')
      await ui.has('Standard PDF prepared')
    },
  ],
  [
    '091',
    async (ui) => {
      await ui.click('Move Park up')
      await ui.click('Undo last move')
      await ui.has('Arrival · 09:23')
    },
  ],
  [
    '092',
    async (ui) => {
      await ui.fill('Check in', '2027-06-13')
      await ui.click('Change dates')
      await ui.has('Stay updated')
    },
  ],
  [
    '093',
    async (ui) => {
      await ui.press('Inbound delay', 'End')
      await ui.click('Switch to 11:30')
      await ui.has('30 minutes to connect')
    },
  ],
  [
    '094',
    async (ui) => {
      await ui.click('Beach')
      await ui.toggle('List view')
      await ui.has('Harbour · Beach')
    },
  ],
  [
    '095',
    async (ui) => {
      await ui.click('East gate')
      await ui.click('Confirm entrance')
      await ui.has('Pickup saved · East gate')
    },
  ],
  [
    '096',
    async (ui) => {
      await ui.toggle('Include checked bag')
      await ui.has('Via Oslo · 6h · €265')
    },
  ],
  [
    '097',
    async (ui) => {
      await ui.choose('Replacement train', '10:45 · Seat 4B')
      await ui.click('Confirm both trains')
      await ui.has('Seat 8A preserved')
    },
  ],
  [
    '098',
    async (ui) => {
      await ui.toggle('Sort by local clock only')
      await ui.has('Wall-clock order')
    },
  ],
  [
    '099',
    async (ui) => {
      await ui.click('Save 16:45 · 1 km')
      await ui.has('Saved showing · Friday')
    },
  ],
  [
    '100',
    async (ui) => {
      await ui.toggle('Offline')
      await ui.has('Live · Last updated 11:45')
    },
  ],
  [
    '101',
    async (ui) => {
      await ui.click('Free 500 MB')
      await ui.click('Resume at 43%')
      await ui.has('Episode 4 ready offline')
    },
  ],
  [
    '102',
    async (ui) => {
      await ui.click('Play track')
      await ui.enter('Move Morning ferry up')
      await ui.enter('Move Morning ferry up')
      await ui.has('Playing · North wind')
      await ui.has('Next · Morning ferry')
    },
  ],
  [
    '103',
    async (ui) => {
      await ui.click('Start recording')
      await ui.click('Pause recording')
      await ui.click('Play segment 1')
      await ui.click('Save draft')
      await ui.has('Draft saved · 1 segment')
    },
  ],
  [
    '104',
    async (ui) => {
      await ui.click('Increase brightness')
      await ui.click('Undo last adjustment')
      await ui.has('Brightness · 140%')
    },
  ],
  [
    '105',
    async (ui) => {
      await ui.choose('Resume from', 'TV · 19:32')
      await ui.click('Continue watching')
      await ui.has('TV · 19:32 · Italian')
    },
  ],
  [
    '106',
    async (ui) => {
      await ui.click('Mute study only')
      await ui.has('Living room 35% · Study 0%')
    },
  ],
  [
    '107',
    async (ui) => {
      await ui.click('Bookmark this position')
      await ui.press('Position', 'Home')
      await ui.click('Jump to 42 s')
      await ui.has('At 42 seconds')
      await ui.click('Play preview')
      await ui.press('Position', 'End')
      await ui.absent('Pause')
      await ui.disabled('Play preview')
    },
  ],
  [
    '108',
    async (ui) => {
      await ui.click('Replace selected photo')
      await ui.has('cover · 100% / azores · 105%')
    },
  ],
  [
    '109',
    async (ui) => {
      await ui.press('In point', 'Home')
      await ui.click('Save trim')
      await ui.has('Saved clip · 24 seconds')
    },
  ],
  [
    '110',
    async (ui) => {
      await ui.click('Duplicate bar')
      await ui.has('B · 440 / 220 / 660 / 440')
    },
  ],
  [
    '111',
    async (ui) => {
      await ui.click('Edit word · peer')
      await ui.fill('Correct word', 'pier')
      await ui.click('Save correction')
      await ui.has('ferry leaves the pier')
    },
  ],
  [
    '112',
    async (ui) => {
      await ui.press('Question', 'ArrowLeft')
      await ui.click('View citation')
      await ui.has('Doors open at 09:00.')
      await ui.click('Back to question')
      await ui.has('When does it open?')
    },
  ],
  [
    '113',
    async (ui) => {
      await ui.click('Continue dictation')
      await ui.click('Switch to typing')
      await ui.click('Save message')
      await ui.has('Could you summarize the notes')
    },
  ],
  [
    '114',
    async (ui) => {
      await ui.click('Apply accepted edits')
      await ui.has('Let’s begin. Please click here.')
    },
  ],
  [
    '115',
    async (ui) => {
      await ui.click('Regenerate unpinned option')
      await ui.has('Kept hebrides · Other option azores')
    },
  ],
  [
    '116',
    async (ui) => {
      await ui.click('Review Food')
      await ui.click('Apple')
      await ui.has('1 mistake left')
    },
  ],
  [
    '117',
    async (ui) => {
      await ui.click('Resume at step 3')
      await ui.fill('3 · 30 ÷ 2', '15')
      await ui.has('Corrected · Step 4')
    },
  ],
  [
    '118',
    async (ui) => {
      await ui.choose('Keep recording', 'Phone')
      await ui.click('Remove duplicate')
      await ui.has('One ride · Phone · 12.5 km')
    },
  ],
  [
    '119',
    async (ui) => {
      await ui.fill('Woke up', '08:00')
      await ui.has('Next day · 8 h 30 min')
    },
  ],
  [
    '120',
    async (ui) => {
      await ui.toggle('Pasta · 180 g')
      await ui.press('Servings', 'End')
      await ui.has('1 of 3 ingredients ready')
    },
  ],
  [
    '121',
    async (ui) => {
      await ui.toggle('Library on macOS')
      await ui.has('Library · macOS')
      await ui.has('Choose a project and target.')
      await ui.click('Run build')
      await ui.has('Built Library · macOS')
    },
  ],
]

for (const [id, check] of checks) {
  test('interactive scenario ' + id, async ({ page }) => {
    await page.goto('/?view=ux-flows#case-' + id, { waitUntil: 'domcontentloaded' })
    const panel = page.locator('[data-scenario="' + id + '"]')
    await expect(panel).toBeVisible()
    await check(exercise(page, panel))
    await expect(panel.getByRole('button', { name: 'Restart', exact: true })).toBeVisible()
  })
}

test.describe('touch scenarios', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('reorder buttons and slider endpoints fit inside the scenario', async ({ page }) => {
    for (const id of ['027', '056', '096', '112']) {
      await test.step('Case ' + id, async () => {
        await page.goto('/?view=ux-flows#case-' + id)
        const panel = page.locator('[data-scenario="' + id + '"]')
        await expect(panel).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        const overflow = () => panel.evaluate((node) => node.scrollWidth - node.clientWidth)
        expect.soft(await overflow(), 'Initial width of case ' + id).toBe(0)
        for (const slider of await panel.getByRole('slider').all()) {
          await slider.press('Home')
          await slider.press('End')
          await expect(slider).toBeFocused()
          expect.soft(await overflow(), 'Slider at maximum in case ' + id).toBe(0)
        }
      })
    }
  })
})
