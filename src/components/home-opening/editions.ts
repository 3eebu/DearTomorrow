// Fictional copy for the homepage only. The illustrations contain no typesetting.
export const editions = [
  {
    id: 'sunday',
    edition: 'The Sunday Edition',
    issue: 27,
    date: '12 Apr 2026',
    weather: 'Sunny · 22°C',
    title: 'Some Words Are Worth Waiting For',
    art: '/desk/sunday-cottage.webp',
    caption: 'A cottage with an envelope at the garden gate',
    article:
      'The postman knew the blue gate by heart. This morning he carried a letter that had taken the long way home, with three stamps and a little sketch of the garden.',
    postscript:
      'The roses along the path had come into bloom just in time. By noon the envelope was open on the kitchen table and the kettle was singing.',
  },
  {
    id: 'afternoon',
    edition: 'The Afternoon Gazette',
    issue: 15,
    date: '9 Apr 2026',
    weather: 'Hazy · 24°C',
    title: 'The Extraordinary Beauty of Ordinary Days',
    art: '/desk/afternoon-books.webp',
    caption: 'A daisy on a steaming mug beside a stack of books',
    article:
      'A book left open on the sill. A warm cup on the table. All afternoon, the sun moved slowly across the page and neither of us thought to turn it.',
    postscript:
      'At a quarter to six we heard the children playing in the lane and decided to take the longer walk back through the park.',
  },
  {
    id: 'little',
    edition: 'The Little Things Journal',
    issue: 19,
    date: '7 Apr 2026',
    weather: 'Clear · 25°C',
    title: 'Local Cat Sleeps Through Important Meeting',
    art: '/desk/little-cat.webp',
    caption: 'Marmalade asleep on a book',
    article:
      'The chair was occupied before anyone else arrived. Despite repeated invitations to join the discussion, Marmalade kept both eyes firmly shut.',
    postscript:
      'The meeting has been moved to the kitchen, where the sound of a spoon against a tin may improve attendance.',
  },
  {
    id: 'weekend',
    edition: 'The Weekend Review',
    issue: 35,
    date: '18 Apr 2026',
    weather: 'Clear · 20°C',
    title: 'Letters Rediscovered in an Old Drawer',
    art: '/desk/weekend-drawer.webp',
    caption: 'An envelope with a crescent seal in a drawer of letters',
    article:
      'Beneath a bundle of ribbons lay a stack of envelopes, each marked with a tiny drawing of the moon. The first was dated the night they met.',
    postscript: 'The last was still unsealed. There was room, just below the signature, for one more line.',
  },
  {
    id: 'keepsake',
    edition: 'The Keepsake Edition',
    issue: 41,
    date: '25 April 2026',
    weather: 'Rain · 18°C',
    title: 'Where Is She Now?',
    art: '/desk/keepsake-portrait.webp',
    caption: 'A woman in silhouette, her hair in a loose bun',
    deck: ['The cinema down the road is closing.', 'I still know which seat she’d pick.'],
    article: [
      'They took the last film off the board on Thursday. By Friday morning, somebody had climbed a ladder and put up three words in its place.',
      'I went in to see if I could buy G12. From there you could see the whole screen and none of the bright green exit sign. She’d figured that out on our third date.',
      'The man in the lobby had a tape measure clipped to his belt. “They come in pairs,” he said. For a second I turned to tell her.',
    ],
    sign: 'Seats for sale.',
    continuation: 'Row G, seats 11 and 12',
    postscript: [
      'There was a little brass plate on the armrest. I’d forgotten about that. She used to trace the numbers with her thumb in the dark.',
      'I asked the man what a pair would cost. He wrote a figure on the back of a ticket and slid it across the counter.',
      '“Will they fit through your front door?” he asked.',
      'On the walk home I tried to picture the two of us getting those seats up the stairs. She’d have taken the heavy end and walked backwards, giving directions the whole way.',
      'I left the chairs there. I kept the ticket.',
    ],
    localTitle: 'Cat takes office',
    local:
      'The new night editor slept through his first shift. The staff voted to keep him on after he caught a moth in the pressroom.',
    advert: 'One perfectly good umbrella for the blue one I left on the bus. Mine knows the way home.',
    letter: '“Your crossword has two answers for 4 down.”',
    reply: 'So did we. Both count.',
  },
  {
    id: 'special',
    edition: 'The Special Edition',
    issue: 1,
    date: '30 Mar 2026',
    weather: 'Sunny · 26°C',
    title: 'Spring Arrives Early',
    art: '/desk/special-blossoms.webp',
    caption: 'A swallow flying beneath a branch of spring blossoms',
    article:
      'The first blossoms opened on Monday morning, a week before anyone expected. Every bicycle in the lane wore a dusting of pink.',
    postscript:
      'Up on the hill a small crowd gathered with baskets and blankets to watch the swallows return.',
  },
] as const;

export type Edition = (typeof editions)[number];
