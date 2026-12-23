// ============================================================
//  QUIZ QUESTIONS
//  - Each round has a title, a subtitle and 10 questions.
//  - "answer" is the exact text of the correct option.
//  - Options are shuffled automatically during the game, so the
//    order you type them in here does not matter.
//  - "fact" is optional and is shown on the TV after the answer.
//  - Scoring: every correct answer is worth 1 point, in every round.
//
//  SOUND ROUNDS (type: 'sound')
//  - Put the MP3 files in the folder  public/sounds/
//  - "sound" is the file path, e.g. '/sounds/clip-mine.mp3'
//  - Each clip has two or more parts, e.g. the film and the character.
//    Players TYPE these answers. Small spelling mistakes are allowed.
//    Add other answers you'll accept to "accept", e.g. ['Bateman'].
//  - "seconds" sets the timer for this round only.
//  - Each part is a separate answer worth 1 point.
//
//  EMOJI ROUNDS (type: 'emoji')
//  - "emoji" is the clue, shown big on the TV and on every phone.
//  - "q" is the question, e.g. 'Which 80s song is this?'
//  - Players TYPE the answer, like the sound and picture rounds.
//
//  ANSWER-SHEET ROUNDS (sheet: true)
//  - All the questions show at once on the TV and phones. There's no timer.
//  - Players can change any answer until the host presses "Lock all answers".
//  - Then the answers are revealed one at a time (use with hideAnswers: true).
//
//  HIDDEN-ANSWER ROUNDS (hideAnswers: true)
//  - Answers and scores are NOT shown after each question.
//  - At the end of the round, the TV goes through every answer in turn.
//  - Used for the alphabet round: each answer starts with the next letter.
//
//  PICTURE ROUNDS (type: 'picture')
//  - Put the images in the folder  public/images/
//  - "image" is the file path, e.g. '/images/pic-01.jpg'
//    (use plain names like pic-01 so the file name doesn't give the answer away)
//  - The picture shows on the TV and on every phone. Players TYPE the answer.
// ============================================================

module.exports = [
  {
    title: 'The 80s',
    subtitle: 'Shoulder pads, synths & big hair',
    questions: [
      {
        q: 'Before he was called Mario, what was the Nintendo hero called in the 1981 arcade game Donkey Kong?',
        options: ['Jumpman', 'Hopman', 'Barrel Boy', 'Super Guy'],
        answer: 'Jumpman',
        fact: 'He was renamed after Mario Segale, the landlord of Nintendo of America\'s warehouse.',
      },
      {
        q: 'Who sings the Christmas song "Driving Home for Christmas"?',
        options: ['Chris Rea', 'Phil Collins', 'Rod Stewart', 'Elton John'],
        answer: 'Chris Rea',
        fact: 'He came up with it while stuck in traffic on the way home.',
      },
      {
        q: "In Raiders of the Lost Ark (1981), what is Indiana Jones afraid of?",
        options: ['Snakes', 'Spiders', 'Rats', 'Heights'],
        answer: 'Snakes',
        fact: '"Snakes. Why\'d it have to be snakes?"',
      },
      {
        q: 'The Rubik\'s Cube was the craze of the early 80s. How many coloured squares does a standard cube have?',
        options: ['54', '48', '36', '64'],
        answer: '54',
        fact: '9 squares on each of its 6 sides.',
      },
      {
        q: 'In the original 1980s Transformers cartoon, what does Optimus Prime transform into?',
        options: ['A lorry', 'A fire engine', 'A police car', 'A sports car'],
        answer: 'A lorry',
      },
      {
        q: 'In 1983, Michael Jackson did the moonwalk on TV for the first time. Which song was he performing?',
        options: ['Billie Jean', 'Beat It', 'Thriller', 'Bad'],
        answer: 'Billie Jean',
      },
      {
        q: 'Which 1985 Kate Bush song became a massive hit again in 2022 thanks to Stranger Things?',
        options: ['Running Up That Hill', 'Wuthering Heights', 'Babooshka', 'Cloudbusting'],
        answer: 'Running Up That Hill',
        fact: 'It reached No.1 in the UK for the first time – 37 years after it came out.',
      },
      {
        q: 'The video game Tetris was created in 1984 in which country?',
        options: ['The Soviet Union', 'Japan', 'The USA', 'The UK'],
        answer: 'The Soviet Union',
        fact: 'It was made by Alexey Pajitnov, a computer engineer in Moscow.',
      },
      {
        q: 'In Bon Jovi\'s "Livin\' on a Prayer" (1986), what are the names of the couple in the song?',
        options: ['Tommy and Gina', 'Johnny and Mary', 'Jack and Diane', 'Danny and Sandy'],
        answer: 'Tommy and Gina',
      },
      {
        q: 'What is the name of the famous song in the Christmas cartoon The Snowman (1982)?',
        options: ['Walking in the Air', 'Flying in the Sky', 'Dancing in the Snow', 'Floating on the Clouds'],
        answer: 'Walking in the Air',
      },
    ],
  },
  {
    title: 'Emoji Songs',
    subtitle: 'Name the song from the emojis',
    type: 'emoji',
    questions: [
      {
        q: 'Which 80s song is this?',
        emoji: '👁️ 🐯',
        parts: [
          { label: 'Song title', answer: 'Eye of the Tiger', accept: ['Eye of Tiger'] },
        ],
        fact: 'Survivor, 1982 – written for Rocky III.',
      },
      {
        q: 'Which 2010s song is this?',
        emoji: '🔺 🟦 ⭕ 👉',
        parts: [
          { label: 'Song title', answer: 'Shape of You', accept: [] },
        ],
        fact: 'Ed Sheeran, 2017.',
      },
      {
        q: 'Which 90s song is this?',
        emoji: '🧊 🧊 👶',
        parts: [
          { label: 'Song title', answer: 'Ice Ice Baby', accept: [] },
        ],
        fact: 'Vanilla Ice, 1990.',
      },
      {
        q: 'Which 2020s song is this?',
        emoji: '🚗 🪪',
        parts: [
          { label: 'Song title', answer: 'Drivers License', accept: ['Drivers Licence', 'Driver\'s License', 'Driver\'s Licence'] },
        ],
        fact: 'Olivia Rodrigo, 2021 – her first single.',
      },
      {
        q: 'Which 2000s song is this?',
        emoji: '🃏 😐',
        parts: [
          { label: 'Song title', answer: 'Poker Face', accept: ['Pokerface'] },
        ],
        fact: 'Lady Gaga, 2008.',
      },
      {
        q: 'Which 80s song is this?',
        emoji: '🌑 🌞 ❤️',
        parts: [
          { label: 'Song title', answer: 'Total Eclipse of the Heart', accept: ['Total Eclipse', 'Total Eclipse of My Heart'] },
        ],
        fact: 'Bonnie Tyler, 1983.',
      },
      {
        q: 'Which 2010s song is this?',
        emoji: '👴 🏘️ 🛣️',
        parts: [
          { label: 'Song title', answer: 'Old Town Road', accept: [] },
        ],
        fact: 'Lil Nas X, 2019 – a record 19 weeks at No.1 in the US.',
      },
      {
        q: 'Which 90s song is this?',
        emoji: '🤔 🧱',
        parts: [
          { label: 'Song title', answer: 'Wonderwall', accept: ['Wonder Wall'] },
        ],
        fact: 'Oasis, 1995.',
      },
      {
        q: 'Which 2000s song is this?',
        emoji: '🤪 😍',
        parts: [
          { label: 'Song title', answer: 'Crazy in Love', accept: [] },
        ],
        fact: 'Beyoncé featuring Jay-Z, 2003.',
      },
      {
        q: 'Which 2020s song is this?',
        emoji: '🚫 🦸',
        parts: [
          { label: 'Song title', answer: 'Anti-Hero', accept: ['Antihero', 'Anti Hero'] },
        ],
        fact: 'Taylor Swift, 2022.',
      },
    ],
  },
  {
    title: 'The 90s',
    subtitle: 'Tamagotchis, boy bands & dial-up',
    questions: [
      {
        q: "What is Homer Simpson's middle name?",
        options: ['Jay', 'James', 'Joseph', 'Jerome'],
        answer: 'Jay',
        fact: 'Creator Matt Groening took it from Bullwinkle J. Moose and Rocky J. Squirrel.',
      },
      {
        q: 'In Home Alone (1990), where is the McCallister family flying to when they leave Kevin behind?',
        options: ['Paris', 'Rome', 'London', 'Miami'],
        answer: 'Paris',
        fact: 'In Home Alone 2 they head to Miami – and Kevin ends up in New York.',
      },
      {
        q: 'In Home Alone, what is the name of the gangster film Kevin watches (and uses to scare people)?',
        options: ['Angels with Filthy Souls', 'Dirty Angels', 'Filthy Animals', 'Gangsters of Chicago'],
        answer: 'Angels with Filthy Souls',
        fact: '"Keep the change, ya filthy animal." The film was made especially for Home Alone.',
      },
      {
        q: 'In Home Alone 2: Lost in New York (1992), which famous hotel does Kevin check into?',
        options: ['The Plaza', 'The Waldorf Astoria', 'The Ritz-Carlton', 'The Four Seasons'],
        answer: 'The Plaza',
        fact: 'Donald Trump has a cameo giving Kevin directions in the lobby.',
      },
      {
        q: "In Friends, what is the name of Ross's pet monkey?",
        options: ['Marcel', 'Marvin', 'Maurice', 'Bananas'],
        answer: 'Marcel',
      },
      {
        q: 'Which Spice Girls song was the UK Christmas Number One in 1996?',
        options: ['2 Become 1', 'Wannabe', 'Say You\'ll Be There', 'Too Much'],
        answer: '2 Become 1',
        fact: 'They got three Christmas No.1s in a row: 1996, 1997 and 1998.',
      },
      {
        q: 'Mariah Carey\'s "All I Want for Christmas Is You" was first released in which year?',
        options: ['1994', '1991', '1996', '1999'],
        answer: '1994',
        fact: 'It took until 2019 to reach No.1 in the US charts.',
      },
      {
        q: "In The Fresh Prince of Bel-Air, what is the name of the Banks family's butler?",
        options: ['Geoffrey', 'Alfred', 'Jarvis', 'Niles'],
        answer: 'Geoffrey',
      },
      {
        q: 'In Toy Story (1995), what is the name of the boy who owns Woody and Buzz?',
        options: ['Andy', 'Sid', 'Danny', 'Billy'],
        answer: 'Andy',
        fact: 'Andy writes his name on the bottom of Woody\'s boot.',
      },
      {
        q: 'In Titanic (1997), what is the name of the blue diamond necklace?',
        options: ['The Heart of the Ocean', 'The Star of the Sea', 'The Blue Tear', 'The Ocean Queen'],
        answer: 'The Heart of the Ocean',
      },
    ],
  },
  {
    title: '2020s to Now',
    subtitle: 'Lockdowns, binge-watching & Barbenheimer',
    questions: [
      {
        q: 'In Ted Lasso, which English football club does Ted manage?',
        options: ['AFC Richmond', 'Richmond Rovers', 'Kingston United', 'Wimbledon Town'],
        answer: 'AFC Richmond',
      },
      {
        q: 'In Squid Game (2021), what is the first game the players have to play?',
        options: ['Red Light, Green Light', 'Tug of War', 'Marbles', 'Glass Bridge'],
        answer: 'Red Light, Green Light',
      },
      {
        q: 'Wednesday Addams\' viral dance in Wednesday (2022) was set to which song by The Cramps?',
        options: ['Goo Goo Muck', 'Bloody Mary', 'Monster Mash', 'Zombie Dance'],
        answer: 'Goo Goo Muck',
        fact: 'TikTok users later re-made it with Lady Gaga\'s "Bloody Mary".',
      },
      {
        q: 'Who directed the 2023 film Barbie?',
        options: ['Greta Gerwig', 'Sofia Coppola', 'Olivia Wilde', 'Christopher Nolan'],
        answer: 'Greta Gerwig',
      },
      {
        q: 'What was the name of Taylor Swift\'s record-breaking 2023–2024 world tour?',
        options: ['The Eras Tour', 'The Midnights Tour', 'The Reputation Tour', 'The Folklore Tour'],
        answer: 'The Eras Tour',
      },
      {
        q: 'YouTubers LadBaby got five UK Christmas No.1s in a row with songs about which food?',
        options: ['Sausage rolls', 'Mince pies', 'Pigs in blankets', 'Brussels sprouts'],
        answer: 'Sausage rolls',
      },
      {
        q: "Which two actors star in Apple TV's musical Christmas Carol film Spirited (2022)?",
        options: [
          'Will Ferrell & Ryan Reynolds',
          'Will Ferrell & Jack Black',
          'Ryan Reynolds & Hugh Jackman',
          'Jim Carrey & Steve Carell',
        ],
        answer: 'Will Ferrell & Ryan Reynolds',
      },
      {
        q: 'Which Stranger Things actor played a violent Santa Claus in the 2022 action film Violent Night?',
        options: ['David Harbour', 'Winona Ryder', 'Joe Keery', 'Matthew Modine'],
        answer: 'David Harbour',
      },
      {
        q: 'In January 2021, Wham!\'s "Last Christmas" finally reached UK No.1. How many years after its release was that?',
        options: ['36 years', '25 years', '30 years', '40 years'],
        answer: '36 years',
      },
      {
        q: "In the hit kids' show Bluey, what is the name of Bluey's dad?",
        options: ['Bandit', 'Chilli', 'Rusty', 'Stripe'],
        answer: 'Bandit',
        fact: 'Chilli is her mum and Stripe is her uncle.',
      },
    ],
  },
  {
    title: 'Christmas & Cult Classics',
    subtitle: 'Festive films, the Goonies and a trip to Springfield',
    questions: [
      {
        q: 'In Home Alone, what does Kevin order for dinner when he is alone?',
        options: ['A lovely cheese pizza', 'A pepperoni pizza', 'Chinese takeaway', 'Macaroni cheese'],
        answer: 'A lovely cheese pizza',
        fact: '"A lovely cheese pizza, just for me."',
      },
      {
        q: "In Home Alone, what is the name of Buzz's pet tarantula?",
        options: ['Axl', 'Slash', 'Ozzy', 'Fang'],
        answer: 'Axl',
      },
      {
        q: 'Which actor plays Ebenezer Scrooge in The Muppet Christmas Carol (1992)?',
        options: ['Michael Caine', 'Patrick Stewart', 'Jim Carrey', 'Alastair Sim'],
        answer: 'Michael Caine',
        fact: 'Gonzo plays Charles Dickens, the narrator.',
      },
      {
        q: 'Josh Brolin played Brand, Mikey\'s big brother, in The Goonies (1985). Which Marvel villain did he play in Avengers: Infinity War (2018)?',
        options: ['Thanos', 'Loki', 'Ultron', 'Red Skull'],
        answer: 'Thanos',
        fact: 'The same year he also played Cable in Deadpool 2.',
      },
      {
        q: 'In Die Hard, what does John McClane write on a dead villain\'s sweatshirt?',
        options: [
          'Now I have a machine gun. Ho-ho-ho.',
          'Merry Christmas from John. Ho-ho-ho.',
          'Yippee-ki-yay. Ho-ho-ho.',
          'Santa says hello. Ho-ho-ho.',
        ],
        answer: 'Now I have a machine gun. Ho-ho-ho.',
      },
      {
        q: 'In Love Actually, Hugh Grant\'s Prime Minister dances around Downing Street to which song?',
        options: [
          '"Jump (For My Love)" by The Pointer Sisters',
          '"Dancing Queen" by ABBA',
          '"Wake Me Up Before You Go-Go" by Wham!',
          '"Footloose" by Kenny Loggins',
        ],
        answer: '"Jump (For My Love)" by The Pointer Sisters',
      },
      {
        q: "In The Nightmare Before Christmas (1993), what is the name of Jack Skellington's ghost dog?",
        options: ['Zero', 'Boo', 'Spooky', 'Casper'],
        answer: 'Zero',
        fact: 'His glowing nose lights the way for the sleigh – just like Rudolph.',
      },
      {
        q: 'In the very first full episode of The Simpsons (a 1989 Christmas special), what job does Homer secretly take to pay for Christmas?',
        options: ['Shopping centre Santa', 'Christmas tree seller', 'Snow plough driver', 'Toy shop elf'],
        answer: 'Shopping centre Santa',
        fact: 'He bets his pay on a greyhound and loses – but the family adopt the dog: Santa\'s Little Helper.',
      },
      {
        q: 'In The Goonies (1985), what does Chunk have to do before the others will let him in through the gate?',
        options: ['The Truffle Shuffle', 'The Chunky Monkey', 'The Jelly Wobble', 'The Belly Bop'],
        answer: 'The Truffle Shuffle',
        fact: 'Chunk was played by Jeff Cohen, who grew up to become a Hollywood lawyer.',
      },
      {
        q: "In Dr. Seuss' How the Grinch Stole Christmas, how many sizes does the Grinch's heart grow?",
        options: ['Three', 'Two', 'Five', 'Ten'],
        answer: 'Three',
      },
    ],
  },
  {
    title: 'Cartoon A to Z',
    subtitle: 'Childhood cartoons – one letter at a time',
    type: 'alphabet',
    hideAnswers: true,
    sheet: true, // all questions at once, no timer, answers can be changed until the host locks them
    questions: [
      {
        q: 'In Rugrats, what\'s the name of Tommy\'s bossy, spoiled older cousin?',
        parts: [
          { label: 'Your answer', answer: 'Angelica', accept: ['Angelica Pickles', 'Angelika'] },
        ],
        fact: 'She keeps her doll Cynthia with her almost everywhere.',
      },
      {
        q: 'SpongeBob SquarePants lives in a pineapple under the sea in which town?',
        parts: [
          { label: 'Your answer', answer: 'Bikini Bottom', accept: ['Bikini Botton'] },
        ],
        fact: 'SpongeBob\'s creator, Stephen Hillenburg, was a marine biology teacher.',
      },
      {
        q: 'Which cowardly pink dog lives with Muriel and Eustace in the middle of Nowhere?',
        parts: [
          { label: 'Your answer', answer: 'Courage', accept: ['Courage the Cowardly Dog'] },
        ],
        fact: 'Eustace\'s catchphrase is "Stupid dog!"',
      },
      {
        q: 'Which boy genius has a secret laboratory that his big sister Dee Dee keeps breaking into?',
        parts: [
          { label: 'Your answer', answer: 'Dexter', accept: ['Dexter\'s Laboratory', 'Dexters Lab'] },
        ],
        fact: 'His arch-rival is his neighbour Mandark.',
      },
      {
        q: 'Which cartoon trio spend their days scamming the kids of the cul-de-sac to buy jawbreakers?',
        parts: [
          { label: 'Your answer', answer: 'Ed, Edd n Eddy', accept: ['Ed Edd and Eddy', 'Ed Edd n Eddy', 'Ed Edd Eddy', 'The Eds', 'Eds'] },
        ],
        fact: 'Edd is nicknamed "Double D".',
      },
      {
        q: 'In Scooby-Doo, which member of Mystery Inc. wears an ascot and is always saying "Let\'s split up, gang"?',
        parts: [
          { label: 'Your answer', answer: 'Fred', accept: ['Fred Jones', 'Freddie', 'Freddy'] },
        ],
        fact: 'The gang drive a van called the Mystery Machine.',
      },
      {
        q: 'Which evil wizard is always trying to catch the Smurfs?',
        parts: [
          { label: 'Your answer', answer: 'Gargamel', accept: ['Gargamell', 'Gargamal'] },
        ],
        fact: 'His cat is called Azrael.',
      },
      {
        q: 'Which hero holds up his magic sword and shouts "By the power of Grayskull!"?',
        parts: [
          { label: 'Your answer', answer: 'He-Man', accept: ['He Man', 'Heman', 'Prince Adam'] },
        ],
        fact: 'His secret identity is Prince Adam of Eternia.',
      },
      {
        q: 'Which bumbling detective says "Go-go-gadget" and has a niece called Penny who really solves the cases?',
        parts: [
          { label: 'Your answer', answer: 'Inspector Gadget', accept: ['Gadget', 'Inspecter Gadget'] },
        ],
        fact: 'Penny\'s dog Brain also helps out, usually in disguise.',
      },
      {
        q: 'Which muscly cartoon character with a giant quiff is always flexing and saying "Man, I\'m pretty"?',
        parts: [
          { label: 'Your answer', answer: 'Johnny Bravo', accept: ['Johnny', 'Bravo', 'Jonny Bravo'] },
        ],
        fact: 'He lives with his mum, Bunny Bravo.',
      },
    ],
  },
  {
    title: 'Gen Z Takeover',
    subtitle: 'No cap – the youngsters should slay this one',
    questions: [
      {
        q: 'Your friend has been online all weekend and is getting worked up over comments. What do you tell them to go and do?',
        options: ['Touch grass', 'Hit the gym', 'Log off life', 'Go goblin mode'],
        answer: 'Touch grass',
        fact: 'It means get off the internet and go outside.',
      },
      {
        q: 'Someone just follows the crowd, never has an original thought and says the same things as everyone else. What are they?',
        options: ['An NPC', 'A sigma', 'A pookie', 'A main character'],
        answer: 'An NPC',
        fact: 'NPC stands for "non-player character" – the background people in video games.',
      },
      {
        q: 'Your mate spends hours on skincare, hair and the gym purely to look as attractive as possible. What are they doing?',
        options: ['Looksmaxxing', 'Glow-grinding', 'Rizzmaxxing', 'Mogging'],
        answer: 'Looksmaxxing',
        fact: '"Maxxing" means maximising – so looksmaxxing is maximising your looks.',
      },
      {
        q: 'Someone takes a bite of your chips without asking. Which "tax" have you just paid?',
        options: ['Fanum tax', 'Rizz tax', 'Skibidi tax', 'Sigma tax'],
        answer: 'Fanum tax',
        fact: 'Named after the streamer Fanum, famous for stealing his friends\' food.',
      },
      {
        q: 'You trip over in front of the whole class. What have you just lost?',
        options: ['Aura points', 'Rizz', 'Clout', 'Drip'],
        answer: 'Aura points',
        fact: 'Doing something cool earns aura; embarrassing yourself loses it.',
      },
      {
        q: 'Someone keeps over-the-top praising a footballer, saying he\'s the greatest ever at everything. What are they doing?',
        options: ['Glazing', 'Capping', 'Yapping', 'Stanning'],
        answer: 'Glazing',
        fact: 'Glazing means praising someone far too much.',
      },
      {
        q: 'Your little brother won\'t stop talking for 20 minutes about his game. What is he doing?',
        options: ['Yapping', 'Glazing', 'Cooking', 'Bussin'],
        answer: 'Yapping',
        fact: 'A "yapper" is someone who never stops talking.',
      },
      {
        q: 'Your friend is convinced a celebrity will reply to her DMs and marry her. What is she being?',
        options: ['Delulu', 'Sus', 'Mid', 'Salty'],
        answer: 'Delulu',
        fact: 'Short for delusional.',
      },
      {
        q: 'You and someone are more than friends but have never made it official. What\'s it called?',
        options: ['A situationship', 'A ghostship', 'A link-up', 'A soft launch'],
        answer: 'A situationship',
        fact: 'A relationship with no label.',
      },
      {
        q: 'Someone says your outfit "ate and left no crumbs". What do they mean?',
        options: ['It looked amazing', 'It was messy', 'It was too big', 'It was copied'],
        answer: 'It looked amazing',
        fact: '"Ate" means you did it brilliantly.',
      },
    ],
  },
];
