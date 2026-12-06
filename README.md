# ✏️ Gwibble

A bare-bones multiplayer draw-and-guess game (like skribbl.io) that runs entirely on **GitHub Pages**. There's no server to set up.

## How it works

GitHub Pages can only serve static files, so players connect **directly to each other** using WebRTC through [PeerJS](https://peerjs.com/). The free PeerJS cloud server is only used to introduce players to each other.

- The person who clicks **Create room** is the **host**. Their browser runs the game (turns, timer, scoring).
- Everyone else joins with the 5-letter room code or the invite link.
- **If the host closes their tab, the game ends for everyone.** The host should keep the tab open. It's fine if the tab is in the background.

## Put it on GitHub Pages

1. Create a new **public** repository on GitHub, for example `GweebanGameHub`.
2. Upload `index.html`. You can drag it into the repo page and use **Add file → Upload files**.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
4. After about a minute, the game will be live at `https://<your-username>.github.io/GweebanGameHub/`.

## Playing

1. Open the site, enter a name, and click **Create room**.
2. Click **Copy invite link** and send it to your friends. They can also type the room code.
3. Pick the number of rounds, the draw time and which word sets to use, then click **Start game**. You need at least 2 players.
4. Each turn, the drawer picks one of 3 words and draws it. Everyone else types guesses in the chat.

### Drawing tools
Pen, eraser, fill bucket, and shape stencils: line, rectangle, circle/ellipse, triangle, star, cube and arrow. To draw a shape, drag it out on the canvas. You can also pick any color with the color picker, choose from 4 brush sizes, undo (the button or Ctrl+Z), and clear the canvas. Clearing can be undone too.

### Custom word sets
In the lobby, the host clicks **Make / edit custom word sets…** to create, edit or delete their own sets. Sets are saved in that browser, so they're still there next time you host on the same computer and browser. Tick any mix of custom and built-in sets before starting.

### Soundtrack
The game shuffles a soundtrack by Wong from the `music` folder. The player in the bottom-left corner shows the song title and has mute, volume and skip controls. Music starts after the first click, because browsers block sound until then. Each player's volume is saved in their browser.

### Scoring
- Guessers earn up to 500 points, and faster guesses earn more (minimum 50).
- The drawer earns 50 points for each player who guesses correctly.
- Up to 2 letters are revealed as hints, at 50% and 25% of the time remaining.
- If a guess is one letter off, the guesser gets a private "close!" message.
- Once you've guessed the word, your chat messages are only shown to the drawer and other players who have guessed it.

## Customizing

Everything is in `index.html`:
- **Built-in word sets:** edit `BUILTIN_SETS` near the top of the `<script>`.
- **Colors and brush sizes:** `COLORS` and `SIZES`.
- **Scoring:** search for `500 * G.timeLeft`.
- **Soundtrack:** put `.mp3` files in the `music` folder and list them in `SOUNDTRACK` (title, file name) in `index.html`.

## Known limits

- A few strict networks (some school or corporate Wi-Fi) block direct peer-to-peer connections. If one player can't connect, they can try a phone hotspot. Fixing this for good would require adding a TURN server to `PEER_OPTS`.
- The free PeerJS cloud server occasionally has downtime. If you can't create a room, wait a bit and try again.
- There's no anti-cheat. The host's browser knows the word. It's meant for playing with friends.
