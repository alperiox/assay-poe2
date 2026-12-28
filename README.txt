ASSAY    /    1.3.0    /    Windows x64

Run Assay.exe from the extracted folder. Keep all its files together. No Python, Node installation or administrator rights are required for this build. Close any older price checker first so it releases its shortcut. This local build is unsigned.

GET STARTED
Assay shows the tier and roll range when included in advanced item text. Max roll means the upper end of the displayed range. Combined stats show each contribution separately. For manual copies use Ctrl+Alt+C, then Clipboard.
Choose your league. Trade home opens the official website in an isolated Electron session. You may need to verify or sign in separately. If the site or an identity provider does not accept an embedded browser, use the arrow at the upper right to open the search in your regular browser.

Hover identified equipment, a currency stack or a rune in the English Path of Exile 2 client and tap the backtick key (`), normally just below Esc. Do not click or pick up the item. Preferences has one-click backtick and Ctrl+Space options. Click Change key, then press a combination to save it. Esc cancels. F1–F11 and backtick work alone. Use Ctrl, Shift or Alt with letters, digits or Space. Avoid game bindings such as WASD movement or Space for dodge. Windows shortcut checks cannot detect game actions. This replaces the clipboard with the advanced item text. Keep the pointer over the item while releasing the keys. The shortcut is registered while the game is in the foreground. Standby outside the game is normal. If another program has claimed the shortcut, copy with Ctrl+C and click Clipboard. Try sample gloves is an offline preview. Its data is illustrative.

CURRENCY AND RUNES
Use the same shortcut or type a name in the search field and press Enter. Select a suggestion when several items match. The exchange panel shows estimates for one item and for the stack in Exalted, Chaos and Divine Orbs when available. Edit Qty to calculate other totals. This does not place orders or change your stash. These estimates are based on PoE2Scout league-wide rates and can differ from individual offers.

Bulk exchange searches sellers of the item. All currencies uses Exalted as the reference for bulk searches, or Chaos for Exalted Orbs. Choose a different reference under Price in, then search again. Listed items runs a name search instead. If a trade link doesn't populate or a commodity isn't listed, check the in-game exchange. Older leagues or newly released items can lack data.

When PoE2Scout prices are enabled, the app downloads a league price list on the first exchange check and reuses it in memory for one hour. Only the league is needed for that request. Disable the option under Preferences to fetch estimates manually.

WINDOW AND TRAY
X and Alt+F4 hide the window. Click the gold A in the notification area to restore it. Windows controls whether the icon appears under the overflow arrow or on the taskbar. Right-click the tray icon and choose Quit Assay to exit. Launching the executable a second time restores the running window. No login startup task is installed.

PRICING
Most affixes start checked at or below the item roll. Any keeps the stat without a numeric comparison. Uncheck to remove it entirely. The greater-than option uses the next displayed step. Damage ranges compare averages. Combined stats may have their own row. Unsupported lines are listed for review. Official trade filters compare resulting stats, not exact internal affix identities. Item properties like total Armour are informational. The site controls price sorting. Listings are asking prices.

Search trade and the shortcut reuse a single page. The six-second local cooldown keeps only the most recent queued search. This does not guarantee exemption from rate limits. Follow any delays or verification shown by the official site. No automated retries or background price polling. The divider between filters and trade is draggable.

UPDATES
Assay makes one unauthenticated request to api.github.com per application launch to check alperiox/assay-poe2 for a newer stable release. Restoring from the tray does not repeat it. GitHub receives normal request metadata including your IP. No item, settings, account data or installed version is sent. Updates are downloaded and installed manually. Offline checks fail silently.

SUPPORT
Optional support for the developer is available at https://buymeacoffee.com/assaypoe2. All features are free.

PRIVACY
The app checks the foreground window title to scope the shortcut. A manual shortcut sends one Ctrl+Alt+C and reads the resulting clipboard text once. Clipboard reads the current text on request. The game process and game files are not read. The item is parsed locally. Trade links send the league, base, rarity or unique name, and selected filters to pathofexile2.com. Optional aggregate unique prices use api.poe2scout.com with the name, category, league and currency. Disable that lookup in Preferences. Settings and the isolated browser profile persist in the Assay app data directory. The app does not import browser cookies.

This product is not affiliated with or endorsed by Grinding Gear Games.
English data adapted from Kvan7/Exiled-Exchange-2. Open-source notices accompany the distribution.

SOURCE BUILD
From the source folder, use current Node.js and npm on Windows x64. Run npm ci, npm test, npm start. Run npm run package for a portable Windows build in ../release. Electron downloads the matching runtime during setup or first use.
