// Fictional copy for the homepage only. The illustrations contain no typesetting.
export const editions = [
  {
    id: 'sunday', edition: 'The Sunday Edition', issue: 27, date: '12 Apr 2026', weather: 'Sunny · 22°C',
    title: 'Some Words Are Worth Waiting For', art: '/desk/cottage.svg',
    article: 'The postman knew the blue gate by heart. This morning he carried a letter that had taken the long way home, with three stamps and a little sketch of the garden.',
    postscript: 'The roses along the path had come into bloom just in time. By noon the envelope was open on the kitchen table and the kettle was singing.',
  },
  {
    id: 'afternoon', edition: 'The Afternoon Gazette', issue: 15, date: '9 Apr 2026', weather: 'Hazy · 24°C',
    title: 'The Extraordinary Beauty of Ordinary Days', art: '/desk/books.svg',
    article: 'A book left open on the sill. A warm cup on the table. All afternoon, the sun moved slowly across the page and neither of us thought to turn it.',
    postscript: 'At a quarter to six we heard the children playing in the lane and decided to take the longer walk back through the park.',
  },
  {
    id: 'little', edition: 'The Little Things Journal', issue: 19, date: '7 Apr 2026', weather: 'Clear · 25°C',
    title: 'Local Cat Sleeps Through Important Meeting', art: '/desk/cat.svg',
    article: 'The chair was occupied before anyone else arrived. Despite repeated invitations to join the discussion, Marmalade kept both eyes firmly shut.',
    postscript: 'The meeting has been moved to the kitchen, where the sound of a spoon against a tin may improve attendance.',
  },
  {
    id: 'weekend', edition: 'The Weekend Review', issue: 35, date: '18 Apr 2026', weather: 'Clear · 20°C',
    title: 'Letters Rediscovered in an Old Drawer', art: '/desk/letter.svg',
    article: 'Beneath a bundle of ribbons lay a stack of envelopes, each marked with a tiny drawing of the moon. The first was dated the night they met.',
    postscript: 'The last was still unsealed. There was room, just below the signature, for one more line.',
  },
  {
    id: 'keepsake', edition: 'The Keepsake Edition', issue: 41, date: '25 Apr 2026', weather: 'Rain · 18°C',
    title: 'A Thousand Moments Worth Remembering', art: '/memory-tree/environment/master-960.webp',
    article: 'We used to measure the years by the marks on the garden wall. Now we count the summers by the branches of the old tree, and the mornings we spent beneath it.',
    postscript: 'When the rain came, we ran inside with our shoes in our hands. A pressed leaf from that day still lives between the last two pages of my book.',
  },
  {
    id: 'special', edition: 'The Special Edition', issue: 1, date: '30 Mar 2026', weather: 'Sunny · 26°C',
    title: 'Spring Arrives Early', art: '/desk/spring.svg',
    article: 'The first blossoms opened on Monday morning, a week before anyone expected. Every bicycle in the lane wore a dusting of pink.',
    postscript: 'Up on the hill a small crowd gathered with baskets and blankets to watch the swallows return.',
  },
] as const;
