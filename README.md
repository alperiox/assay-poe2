# Assay

A Windows desktop price checker for Path of Exile 2. Compare an item with official trade listings, adjust the rolls, and search again without opening another browser window.

[Download for Windows](https://github.com/alperiox/assay-poe2/releases/latest) · [Buy Me a Coffee](https://buymeacoffee.com/assaypoe2)

![Assay welcome screen with the item controls and trade pane](docs/images/welcome.png)

## Quick start

1. Download the Windows x64 ZIP from [Releases](https://github.com/alperiox/assay-poe2/releases). Extract the whole folder and launch **Assay.exe**. The portable build is unsigned.
2. Select your league. Use **Trade home** to sign in if needed.
3. Hover an English item in the game and tap the **backtick** key below Esc. Change it under **Preferences** if it conflicts with a game action.
4. Uncheck an affix to remove it. Select **Any** to require the stat at any roll. Use **Search trade** to compare the results.

Assay shows the tier and roll range when included in advanced item text. Max roll means the upper end of the displayed range. Combined stats show each contribution separately. For manual copies use Ctrl+Alt+C, then Clipboard.

Try sample gloves to explore the filters without launching the game. You can also search exchange items by name or copy a stack to estimate its total value. Trade listings show asking prices. PoE2Scout estimates can lag the market.

Closing the window hides Assay in the Windows notification area. Right-click the tray icon and select **Quit Assay** to exit.

## Screenshots

### Equipment

Adjust each affix independently. The sample gloves show how Assay combines two Life rolls into one searchable total.

![Sample gloves with four selected affixes and individual roll controls](docs/images/equipment.png)

### Currency and runes

Compare a single item with the value of the whole stack. The prices shown here are an example from a single league.

![Exchange values for a stack of Armourer's Scrap in Exalted, Chaos and Divine Orbs](docs/images/currency.png)

## Support

If Assay saves you time pricing loot, you can [buy me a coffee](https://buymeacoffee.com/assaypoe2). Support is optional and every feature is free.

## Privacy and updates

- Assay checks which window is active so the shortcut only runs in PoE 2. The shortcut replaces the clipboard with the item description. The item is parsed on your computer.
- The official site receives your league and trade filters. Its embedded browser session is stored locally. Use the external browser button if sign-in fails.
- Optional [PoE2Scout](https://poe2scout.com) lookups send your league and, for uniques, the item name and category. Exchange data is cached in memory for one hour. Disable lookups in Preferences.
- Once per app launch, Assay asks GitHub for the latest public release. The check sends no item text, account details, installed version or machine ID. Like any web request, it exposes normal connection metadata including the IP address. Downloads and installation are manual.

See [the guide](README.txt) for shortcut choices, limitations and troubleshooting.

## Build on Windows x64

Use current Node.js 24 or 26 and npm. Electron downloads its runtime on first use.

    npm ci
    npm test
    npm start
    npm run package

The package command writes the portable app under the sibling release directory. Keep the app files together when distributing it. Publish stable releases with tags like v1.2.0 for the update checker.

## Attribution

This product is not affiliated with or endorsed by Grinding Gear Games.

English item and modifier data adapted from [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2). See [data attribution](Data-License.txt) and the font licenses in the fonts directory. Third-party materials retain their respective licenses.
