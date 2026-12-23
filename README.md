# 🎄 The Christmas Quiz

A free, phone-controlled party quiz for Christmas, inspired by games like Jackbox (this is not a Jackbox product). The quiz shows on a TV or laptop screen, and everyone answers on their own phone. Nobody needs to install an app.

Play it in one room on your home Wi-Fi, or put it online for free so family in different houses can join (see the end of this page).

- **7 rounds ready to play**, plus two round types you can fill with your own clips and pictures (see below). Before you start, you can untick any rounds you don't want to play.
  1. The 80s (10 questions, multiple choice)
  2. Emoji Songs (10 songs from the 80s to now shown as emojis: players type the title)
  3. The 90s (10 questions, multiple choice)
  4. 2020s to Now (10 questions, multiple choice)
  5. Christmas & Cult Classics (10 questions, multiple choice)
  6. Cartoon A to Z (10 questions on nostalgic kids' cartoons from the 80s to the 2000s: each answer starts with the next letter of the alphabet. All 10 questions show at once with **no timer**; players can change any answer until the host presses **Lock all answers**, then the answers are revealed one at a time)
  7. Gen Z Takeover (10 questions on slang, YouTubers, apps and games – the younger players' round)
- **Timer:** 60 seconds per question by default, or choose 30, 45 or 90 seconds on the TV before starting. The game moves on as soon as everyone has answered. Or choose **No timer**: each question then stays open until the host presses **Reveal answer** (or Space).
- **Typed answers are marked automatically**, and small spelling mistakes are allowed. The host can click any typed answer on the TV to switch it between right and wrong.
- Multiple-choice questions have 4 answers. Every question has a timer: 60 seconds by default, or choose 30, 45 or 90 seconds on the TV before starting. As soon as everyone has locked in an answer, the game moves on without waiting for the timer.
- **Scoring is simple: 1 point for every correct answer**, in every round. Speed doesn't matter. Players on the same score share a position, e.g. "joint 2nd".
- Up to 24 players.

---

## How to run it at home (step by step)

You need:
- **A laptop** (Windows or Mac). It runs the quiz and shows it on the TV.
- **An HDMI cable**, or screen mirroring, to put the laptop screen on the TV. You can also just use the laptop screen.
- **Home Wi-Fi.** All the phones must be on the **same Wi-Fi as the laptop**.

### Step 1: Install Node.js (one time only)

Node.js is free software that runs the quiz.

1. Go to **https://nodejs.org**
2. Click the big **"LTS"** download button.
3. Open the file you downloaded and click through the installer, accepting the defaults.

### Step 2: Download the quiz (one time only)

1. On the GitHub page for this project, click the green **"Code"** button, then **"Download ZIP"**.
2. Find the ZIP file in your Downloads folder.
   - **Windows:** right-click it and choose **Extract All**.
   - **Mac:** double-click it.
3. You now have a folder called something like `quiz-main`. Move it to your Desktop so it is easy to find.

### Step 3: Open a terminal in the quiz folder

- **Windows:** open the `quiz-main` folder. Click the address bar at the top of the window, type `cmd`, and press **Enter**. A black window opens.
- **Mac:** open the **Terminal** app (press Cmd + Space and type "Terminal"). Type `cd ` (with a space after it), drag the `quiz-main` folder into the Terminal window, then press **Enter**.

### Step 4: Install and start the quiz

Type this command and press **Enter**. You only need it the first time, and it takes about a minute:

```
npm install
```

Then type this and press **Enter**:

```
npm start
```

You should see:

```
  🎄 Christmas Quiz is running!

  TV / host screen:  http://localhost:3000/host
  Phones join at:    http://192.168.1.23:3000
```

**Leave this window open** for the whole game. Closing it stops the quiz.

### Step 5: Put the quiz on the TV

1. On the laptop, open Chrome, Edge or Safari and go to **http://localhost:3000/host**
2. Press **F11** (Windows) or **Ctrl + Cmd + F** (Mac) to go full screen.

The TV now shows a 4-letter **room code**, a web address and a QR code.

### Step 6: Players join on their phones

Each player either:
- **points their phone camera at the QR code** on the TV and taps the link, **or**
- opens a web browser and types in the address shown on the TV (for example `192.168.1.23:3000`), then enters the room code.

They type their name and tap **Join game**. Their name appears on the TV.

While you wait, you can choose the **time per question** (30, 45, 60 or 90 seconds, or **No timer**) and untick any rounds you don't want to play.

### Step 7: Play

- Click **Start game** on the laptop, or press the **Space bar**.
- From then on, keep pressing **Space** (or clicking the green button) to move forward: start round → question → reveal answer → next question, and so on.
- **Went too fast?** Press the **◀ Back** button (or the **Left arrow** key) to go back one step. You can press it several times. Any points from the steps you undo are taken off again, and players' answers are kept.
- When everyone has answered, the answer is revealed automatically. If someone is too slow, the answer is revealed when the timer runs out.
- After each round the TV shows the leaderboard. At the end there is a podium for the top 3.

### Handy things to know

- **A phone locks or someone closes the page:** they open the same address again and rejoin automatically with their score kept.
- **Removing a player:** in the waiting screen before the game starts, click their name on the TV.
- **Sound:** click the 🔊 speaker icon at the bottom of the TV screen to switch sound on or off.
- **Late arrivals** can join mid-game. They start on 0 points.
- **Playing again:** at the end, click **Play again**. Everyone stays in and all scores go back to zero.

### If phones can't connect

1. Check every phone is on the **same Wi-Fi** as the laptop, not on 4G/5G mobile data.
2. **Windows:** the first time you run `npm start`, Windows may show a **firewall** pop-up. Tick **Private networks** and click **Allow**. If you missed it, close the black window, open it again and run `npm start` again.
3. Some guest Wi-Fi networks, and some office networks, stop devices from seeing each other. Use your normal home Wi-Fi.
4. If the laptop is connected to more than one network (for example a VPN), the address on the TV might be the wrong one. Turn off the VPN and reload the TV page.

---

## Changing the questions

All questions are in the file **`questions.js`**. Open it with any text editor (Notepad on Windows, TextEdit on Mac). Each question looks like this:

```js
{
  q: "What is Homer Simpson's middle name?",
  options: ['Jay', 'James', 'Joseph', 'Jerome'],
  answer: 'Jay',
  fact: 'Optional fun fact shown after the answer.',
},
```

- `answer` must be **exactly the same text** as one of the `options`.
- The order of the options doesn't matter. They are shuffled during the game.
- After saving your changes, stop the quiz (press **Ctrl + C** in the terminal window) and run `npm start` again.

To change the timer, use the **Time per question** buttons on the TV's waiting screen before you start the game.

---

## Add your own Sound Bites round (optional)

This round isn't included, because film clips belong to the studios. You can add your own for a private game at home.

- The TV, and every phone, plays a short clip on repeat. Players **type** which film it's from, which actor says it and which character they play.
- Each correct answer is worth 1 point.
- Phones only play sound after a tap, so each phone shows **"Tap here to turn on sound"** at the start of the round.

**How to add it:**
1. Get each clip as an **MP3** file, ideally 3–10 seconds long.
2. Give each file a plain name with no spaces that **doesn't give the answer away** (players' phones can see the file name), e.g. `clip-01.mp3`.
3. Put the files in the **public/sounds** folder.
4. Open **questions.js** and paste this round into the list, for example after `The 90s` round:

```js
{
  title: 'Sound Bites',
  subtitle: 'Name the film, the actor AND the character',
  type: 'sound',
  seconds: 60,
  questions: [
    {
      sound: '/sounds/clip-01.mp3',
      parts: [
        { label: 'Which film?', answer: 'Elf' },
        { label: 'Which actor says it?', answer: 'Will Ferrell', accept: ['Ferrell'] },
        { label: 'Which character?', answer: 'Buddy', accept: ['Buddy the Elf', 'Buddy Hobbs'] },
      ],
    },
    // copy the block above for each clip
  ],
},
```

- `accept` is an optional list of other answers that should also count.
- You can remove a part, e.g. the character, if a clip doesn't need it.

## Add your own Picture This round (optional)

Also left out because film stills belong to the studios. The TV and every phone show a picture, and players **type** which film it's from.

1. Save each picture as a **JPG** or **PNG** with a plain name, e.g. `pic-01.jpg`.
2. Put the files in the **public/images** folder.
3. Open **questions.js** and paste this round into the list:

```js
{
  title: 'Picture This',
  subtitle: 'Which film is this still from?',
  type: 'picture',
  questions: [
    {
      image: '/images/pic-01.jpg',
      parts: [{ label: 'Which film?', answer: 'Elf', accept: ['Elf the movie'] }],
      fact: 'Will Ferrell as Buddy.',
    },
    // copy the block above for each picture
  ],
},
```

- `fact` is optional and shows on the TV with the answer.
- After changing questions.js, restart the quiz (press **Ctrl + C** in the terminal window, then run `npm start` again).

## Optional: put it online, so players don't need the same Wi-Fi

You only need this if you want people to play from different houses, for example over a video call. You can host it for free on a service such as **Render** (https://render.com):

1. Create a free GitHub account at https://github.com if you don't have one. On this project's GitHub page, click **Fork** (top right), then **Create fork**. You now have your own copy, which you can edit.
2. Create a free Render account and connect your GitHub account.
3. Click **New → Web Service** and pick your copy of the repository.
4. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
5. Click **Create**. When it finishes, Render gives you a web address such as `https://your-quiz.onrender.com`.
6. Open `https://your-quiz.onrender.com/host` on the TV. Players use the address shown on screen.

Notes:
- Free Render services go to sleep when nobody is using them. Open the page about a minute before you start so it has time to wake up.
- Render restarts the service when you change your files on GitHub. A restart ends any game in progress, so don't edit while you're playing.

---

## Files in this project

| File | What it does |
|---|---|
| `questions.js` | All the rounds and questions. Edit this to change the quiz. |
| `server.js` | Runs the game: rooms, timer, scores. |
| `public/host.html`, `public/host.js` | The TV screen. |
| `public/index.html`, `public/player.js` | The phone screen. |
| `public/style.css` | Colours and layout. |
| `public/sounds/` | Put your own MP3 clips here (optional). |
| `public/images/` | Put your own pictures here (optional). |

---

## Licence

The code and the written questions are free to use and change under the MIT licence (see `LICENSE`). Use your own clips and pictures only where you have the right to.
