# Gweeban Game Hub

Gweeba Avenue: the Gweeban game hub, hosted on GitHub Pages.

**Play:** https://noaigd.github.io/GweebanGameHub/

## Games
- **Gweebillion**: name the answer nobody else would.
- **Gweeble**: guess the Father, one letter at a time (`gweeble.html`).
- **sWongdle**: name the Wong song from the shortest clip (`wongdle.html`).
- **Gwibble**: multiplayer draw-and-guess (`gwibble/`). One player creates a room and shares the invite link. Players connect directly to each other through PeerJS, so the host has to keep their tab open.
- **Gwabble**: multiplayer Gweeban Scrabble (`gwabble.html`). It uses room codes and invite links like Gwibble, and the host has to keep their tab open.
- **Gwibbage**: two-player cribbage to 121 (`gwibbage.html`), against the computer or a friend. Friend games use room codes and invite links too.

## Gweeban Casino
Opens from its card on the home page. Games live in `casino/` and use Gweebcoin, a pretend currency kept in Supabase. The database decides every result and pays out.
- **Roulette**: `casino/roulette.html`, with Joe as the dealer.
- **Blackjack**: `casino/blackjack.html`. The database function `casino_blackjack` deals and keeps Joe's face-down card secret until the hand is over.
- **Slots**: `casino/slots.html`. The odds and payouts are in the database function `casino_slots`.
- **Slots Deluxe**: `casino/deluxe.html`. The reels, odds and payouts are in the database function `casino_deluxe`.
- **Graphs**: drawn in `index.html` (`drawEarn`). The database decides who can see whose, and keeps each player's Hide my graphs setting.
- **Coins from other games**: the database function `casino_bonus` works them out from each player's saved stats. Answers that pay 10 are listed in the `casino_rare_answers` table. Nothing in the games themselves.
- **Tabs**: Games, Shop, Leaderboards and Graphs, all in `index.html` (`CASTABS`).
- **The Mine**: `casino/mine.html`. The database decides what's in every rock, checks that nobody digs faster than a person could, and sells the upgrades. Change starting numbers, prices and odds in the one row of the `mine_settings` table (`gain` is how much each level adds, `grow` is how much more each level costs). Each player's levels, rocks and distance are in `mine_players`.
- **Ways to earn**: the casino's Earn tab (`#earn`). `gweeban-earn-setup.sql` counts what each player does from the stats the games already save, and pays by itself. Amounts are in the one row of the `earn_settings` table, and the quests are in `earn_quests` (change the words or goal, or untick `active`). A new day starts at midnight in the `tz` time zone.
- **Shrines**: the row at the top of the Shop is in `index.html` (`shrineRow`). Rolling, the 3D heads and Your looks are in `casino/shrine.html`. Prices, odds, what's in each shrine and who has what are in the database (`shrines`, `shrine_items`, `shrine_owned`, `shrine_looks`). You can change prices and odds in the `shrines` table in Supabase. Each shrine also has one 4th Dimensional (`4d` in `shrine_items`), which its owner designs from scratch.
- **Name colors, avatar borders, fonts and nameplates**: drawn by `assets/look.js`, everywhere a name or avatar shows up (nameplates only in the online list). The font files are in `assets/fonts/` and the nameplate photos are in `assets/plates/`, 1000 x 200. To add a photo, put it there, add it to `PLATES` in `look.js`, and add a row to `shrine_items`. The online list borders are put away for now: tick `active` on the `borders` row in the `shrines` table to bring them back.
- **Shop**: in `index.html` (`renderStore`). Items, prices and who owns what are in the database (`store_items`, `store_owned`, `store_looks`), and their pictures are in `assets/store/`.
- **Adding something to the shop**: open `casino/store-workshop.html`. It has templates, shows your design on a profile, and writes the script that puts it on sale. Change prices later in the `store_items` table in Supabase.
- **Shared by every table**: `casino/table.css` and `casino/table.js` (Joe, the wallet, percent chips).
- **Joe's lines**: `casino/joe-lines.txt`. A plain text file with everything Joe says. Edit it in Notepad and push it.

## Folders
```
index.html        the hub home page and Gweebillion
gweeble.html      Gweeble
wongdle.html      sWongdle
gwibble/          Gwibble
gwabble.html      Gwabble
gwibbage.html     Gwibbage
devlog.html       the dev log (what's new)
privacy.html      privacy & credits
casino/           casino games (the mine, roulette, blackjack, slots, slots deluxe)
assets/look.js    frames, nameplates, banners and stickers people wear (home page and multiplayer games)
assets/store/     pictures for things sold in the shop
assets/fonts/     fonts from the shrines (all free to use: SIL Open Font License or Apache License)
assets/plates/    photos for nameplates
assets/shrines/   each shrine's picture (.webp), and the shape (.json) and face (.jpg) of its 3D head
assets/joe.js     reads Joe's lines
assets/casino.js  the Gweebcoin wallet, shared by every casino game
assets/sfx.js      sound effect switch, volume and player (no sounds in it yet)
assets/wager.js    wagers on Gwibble, Gwabble and Gwibbage
assets/rooms.js    the open rooms list on the start screens of Gwibble, Gwabble and Gwibbage
assets/           images, plus all the music (assets/music), shared by every game
```

## Links
- `.../GweebanGameHub/#gweeble`, `#wongdle`, `#gwibble`, `#gwabble` or `#gwibbage` opens that game directly.
- `.../GweebanGameHub/#gwibble-CODE` opens Gwibble with a room code filled in. This is what Gwibble's "Copy invite link" button makes. `#gwabble-CODE` and `#gwibbage-CODE` do the same for Gwabble and Gwibbage.

## Updating
1. Put changed files in the repo folder: `Documents\GitHub\GweebanGameHub`.
2. In GitHub Desktop, click **Commit to main**, then **Push origin**.
3. The site updates within a few minutes. Press Ctrl+Shift+R to see it right away.

## Trying the new layout
`layout-preview.html` is the home page with its menus reorganized. Nothing links to it, so only people with the address see it. If it becomes the real one, it replaces `index.html`. If not, delete it.
