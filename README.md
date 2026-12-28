# Gweeban Game Hub

Gweeba Avenue: the Gweeban game hub, hosted on GitHub Pages.

**Play:** https://noaigd.github.io/GweebanGameHub/

## Games
- **Gweebillion**: name the answer nobody else would.
- **Gweeble**: guess the Father, one letter at a time (`gweeble.html`).
- **sWongdle**: name the Wong song from the shortest clip (`wongdle.html`).
- **Gwibble**: multiplayer draw-and-guess (`gwibble/`). One player creates a room and shares the invite link. Players connect directly to each other through PeerJS, so the host has to keep their tab open.
- **Gwabble**: multiplayer Gweeban Scrabble (`gwabble.html`). It uses room codes and invite links like Gwibble, and the host has to keep their tab open.

## Folders
```
index.html        the hub home page and Gweebillion
gweeble.html      Gweeble
wongdle.html      sWongdle
gwibble/          Gwibble
gwabble.html      Gwabble
devlog.html       the dev log (what's new)
privacy.html      privacy & credits
assets/           images, plus all the music (assets/music), shared by every game
```

## Links
- `.../GweebanGameHub/#gweeble`, `#wongdle`, `#gwibble` or `#gwabble` opens that game directly.
- `.../GweebanGameHub/#gwibble-CODE` opens Gwibble with a room code filled in. This is what Gwibble's "Copy invite link" button makes. `#gwabble-CODE` does the same for Gwabble.

## Updating
1. Put changed files in the repo folder: `Documents\GitHub\GweebanGameHub`.
2. In GitHub Desktop, click **Commit to main**, then **Push origin**.
3. The site updates within a few minutes. Press Ctrl+Shift+R to see it right away.
