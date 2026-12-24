import type { ListeningExercise } from '../types';
import { TALKS } from './talks';

const SHORT: ListeningExercise[] = [
  // ─── A1 DICTATION (listen_01–listen_04) ────────────────────────────
  {
    id: 'listen_01',
    type: 'dictation',
    level: 'A1',
    topic: 'daily',
    script: 'I wake up at seven every morning.',
    questions: [
      {
        id: 'listen_01_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'I wake up at seven every evening.',
          'I woke up at seven every morning.',
          'I wake up at eleven every morning.',
          'I wake up at seven every morning.',
        ],
        answerIndex: 3,
      },
    ],
  },
  {
    id: 'listen_02',
    type: 'dictation',
    level: 'A1',
    topic: 'family',
    script: 'My sister has two small children.',
    questions: [
      {
        id: 'listen_02_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'My brother has two small children.',
          'My sister has two small cats.',
          'My sister has two small children.',
          'My sister has three small children.',
        ],
        answerIndex: 2,
      },
    ],
  },
  {
    id: 'listen_03',
    type: 'dictation',
    level: 'A1',
    topic: 'food',
    script: 'I would like a cup of tea, please.',
    questions: [
      {
        id: 'listen_03_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'I would like a cup of coffee, please.',
          'I would like a pot of tea, please.',
          'I would like a glass of tea, please.',
          'I would like a cup of tea, please.',
        ],
        answerIndex: 3,
      },
    ],
  },
  {
    id: 'listen_04',
    type: 'dictation',
    level: 'A1',
    topic: 'shopping',
    script: 'How much does this bag cost?',
    questions: [
      {
        id: 'listen_04_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'How much does this book cost?',
          'How much does this bag cost?',
          'How much did this bag cost?',
          'How many bags do you have?',
        ],
        answerIndex: 1,
      },
    ],
  },

  // ─── A1 COMPREHENSION (listen_05–listen_07) ────────────────────────
  {
    id: 'listen_05',
    type: 'comprehension',
    level: 'A1',
    topic: 'travel',
    title: 'At the Train Station',
    script:
      'I am at the train station. I want to go to Prague. The next train leaves at ten. I need to buy a ticket.',
    questions: [
      {
        id: 'listen_05_q1',
        type: 'mcq',
        question: 'Where is the speaker?',
        options: ['At the airport', 'At the bus stop', 'At the train station', 'At home'],
        answerIndex: 2,
        quote: 'I am at the train station.',
      },
      {
        id: 'listen_05_q2',
        type: 'truefalse',
        question: 'The next train leaves at ten.',
        options: ['True', 'False'],
        answerIndex: 0,
        quote: 'The next train leaves at ten.',
      },
    ],
  },
  {
    id: 'listen_06',
    type: 'comprehension',
    level: 'A1',
    topic: 'weather',
    title: 'A Sunny Day',
    script:
      'It is sunny today. It is warm outside. I don\'t need a jacket. I am going to go to the park.',
    questions: [
      {
        id: 'listen_06_q1',
        type: 'mcq',
        question: 'What is the weather like?',
        options: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'],
        answerIndex: 0,
        quote: 'It is sunny today.',
      },
      {
        id: 'listen_06_q2',
        type: 'truefalse',
        question: 'The speaker needs a jacket.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: "I don't need a jacket.",
      },
    ],
  },
  {
    id: 'listen_07',
    type: 'comprehension',
    level: 'A1',
    topic: 'freetime',
    title: 'My Favourite Book',
    script:
      'I like to read books. My favourite book is about animals. I read every evening before bed.',
    questions: [
      {
        id: 'listen_07_q1',
        type: 'mcq',
        question: 'What does the speaker like to do?',
        options: ['Watch TV', 'Cook dinner', 'Play games', 'Read books'],
        answerIndex: 3,
        quote: 'I like to read books.',
      },
      {
        id: 'listen_07_q2',
        type: 'mcq',
        question: 'When does the speaker read?',
        options: ['In the morning', 'Every evening', 'After lunch', 'At weekends'],
        answerIndex: 1,
        quote: 'I read every evening before bed.',
      },
    ],
  },

  // ─── A1 GAPFILL (listen_08–listen_10) ──────────────────────────────
  {
    id: 'listen_08',
    type: 'gapfill',
    level: 'A1',
    topic: 'health',
    script: 'I have a headache and I feel tired.',
    questions: [
      {
        id: 'listen_08_q1',
        type: 'fill',
        question: 'I have a ___ and I feel tired.',
        answer: 'headache',
      },
    ],
  },
  {
    id: 'listen_09',
    type: 'gapfill',
    level: 'A1',
    topic: 'work',
    script: 'She works in a hospital as a nurse.',
    questions: [
      {
        id: 'listen_09_q1',
        type: 'fill',
        question: 'She works in a ___ as a nurse.',
        answer: 'hospital',
      },
    ],
  },
  {
    id: 'listen_10',
    type: 'gapfill',
    level: 'A1',
    topic: 'education',
    script: 'The students are in the classroom.',
    questions: [
      {
        id: 'listen_10_q1',
        type: 'fill',
        question: 'The students are in the ___.',
        answer: 'classroom',
      },
    ],
  },

  // ─── A2 DICTATION (listen_11–listen_15) ────────────────────────────
  {
    id: 'listen_11',
    type: 'dictation',
    level: 'A2',
    topic: 'travel',
    script: 'We missed the bus so we took a taxi to the airport.',
    questions: [
      {
        id: 'listen_11_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'We missed the bus so we walked to the airport.',
          'We missed the train so we took a taxi to the airport.',
          'We missed the bus so we took a taxi to the airport.',
          'We caught the bus so we took a taxi to the airport.',
        ],
        answerIndex: 2,
      },
    ],
  },
  {
    id: 'listen_12',
    type: 'dictation',
    level: 'A2',
    topic: 'health',
    script: 'You should drink plenty of water when you have a cold.',
    questions: [
      {
        id: 'listen_12_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'You should drink plenty of water when you have a cold.',
          'You should eat plenty of fruit when you have a cold.',
          'You should drink plenty of juice when you have a cold.',
          'You should drink plenty of water when you have a fever.',
        ],
        answerIndex: 0,
      },
    ],
  },
  {
    id: 'listen_13',
    type: 'dictation',
    level: 'A2',
    topic: 'sports',
    script: 'My brother plays football every Saturday afternoon.',
    questions: [
      {
        id: 'listen_13_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'My brother plays basketball every Saturday afternoon.',
          'My brother plays football every Sunday afternoon.',
          'My brother plays football every Saturday morning.',
          'My brother plays football every Saturday afternoon.',
        ],
        answerIndex: 3,
      },
    ],
  },
  {
    id: 'listen_14',
    type: 'dictation',
    level: 'A2',
    topic: 'media',
    script: 'She spends too much time watching videos on her phone.',
    questions: [
      {
        id: 'listen_14_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'She spends too much time playing games on her phone.',
          'She spends too much money watching videos on her phone.',
          'She spends too much time watching videos on her phone.',
          'He spends too much time watching videos on his phone.',
        ],
        answerIndex: 2,
      },
    ],
  },
  {
    id: 'listen_15',
    type: 'dictation',
    level: 'A2',
    topic: 'weather',
    script: 'It has been raining all day and the streets are wet.',
    questions: [
      {
        id: 'listen_15_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'It has been raining all day and the streets are wet.',
          'It has been raining all night and the streets are wet.',
          'It has been snowing all day and the streets are wet.',
          'It has been raining all day and the parks are wet.',
        ],
        answerIndex: 0,
      },
    ],
  },

  // ─── A2 COMPREHENSION (listen_16–listen_22) ────────────────────────
  {
    id: 'listen_16',
    type: 'comprehension',
    level: 'A2',
    topic: 'daily',
    title: "Tom's Morning",
    script:
      'Tom usually gets up at half past six. He has a shower and then eats breakfast with his family. He leaves the house at quarter past seven and walks to work. It takes him about twenty minutes.',
    questions: [
      {
        id: 'listen_16_q1',
        type: 'mcq',
        question: 'What time does Tom get up?',
        options: ['At six', 'At half past six', 'At seven', 'At quarter past seven'],
        answerIndex: 1,
        quote: 'Tom usually gets up at half past six.',
      },
      {
        id: 'listen_16_q2',
        type: 'truefalse',
        question: 'Tom has breakfast with his family.',
        options: ['True', 'False'],
        answerIndex: 0,
        quote: 'He has a shower and then eats breakfast with his family.',
      },
      {
        id: 'listen_16_q3',
        type: 'mcq',
        question: 'How long does it take Tom to get to work?',
        options: ['Five minutes', 'Ten minutes', 'Fifteen minutes', 'Twenty minutes'],
        answerIndex: 3,
        quote: 'It takes him about twenty minutes.',
      },
    ],
  },
  {
    id: 'listen_17',
    type: 'comprehension',
    level: 'A2',
    topic: 'family',
    title: 'Sunday Lunch',
    script:
      'My name is Anna and I have a big family. I have two brothers and one sister. My older brother is married and has a baby daughter. We all meet at my parents\' house every Sunday for lunch.',
    questions: [
      {
        id: 'listen_17_q1',
        type: 'mcq',
        question: 'How many brothers does Anna have?',
        options: ['One', 'Two', 'Three', 'Four'],
        answerIndex: 1,
        quote: 'I have two brothers and one sister.',
      },
      {
        id: 'listen_17_q2',
        type: 'truefalse',
        question: 'Anna\'s older brother has a baby son.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'My older brother is married and has a baby daughter.',
      },
      {
        id: 'listen_17_q3',
        type: 'mcq',
        question: 'When does the family meet?',
        options: ['Every Saturday', 'Every Sunday', 'Every Friday', 'Once a month'],
        answerIndex: 1,
        quote: "We all meet at my parents' house every Sunday for lunch.",
      },
    ],
  },
  {
    id: 'listen_18',
    type: 'comprehension',
    level: 'A2',
    topic: 'food',
    title: 'An Italian Restaurant',
    script:
      'Last night we went to an Italian restaurant. I had pasta with tomato sauce and my friend ordered a large pizza. The food was delicious but the service was a bit slow. We waited thirty minutes for our meal.',
    questions: [
      {
        id: 'listen_18_q1',
        type: 'mcq',
        question: 'What kind of restaurant did they go to?',
        options: ['Chinese', 'Mexican', 'Italian', 'French'],
        answerIndex: 2,
        quote: 'Last night we went to an Italian restaurant.',
      },
      {
        id: 'listen_18_q2',
        type: 'truefalse',
        question: 'They waited about half an hour for their food.',
        options: ['True', 'False'],
        answerIndex: 0,
        quote: 'We waited thirty minutes for our meal.',
      },
    ],
  },
  {
    id: 'listen_19',
    type: 'comprehension',
    level: 'A2',
    topic: 'shopping',
    title: 'New Shoes',
    script:
      'I went to the shopping centre yesterday to buy new shoes. I tried on three pairs but they were all too expensive. In the end, I found a nice pair in a small shop near my house. They were on sale for half price.',
    questions: [
      {
        id: 'listen_19_q1',
        type: 'mcq',
        question: 'What did the speaker want to buy?',
        options: ['New shoes', 'A jacket', 'A bag', 'A dress'],
        answerIndex: 0,
        quote: 'I went to the shopping centre yesterday to buy new shoes.',
      },
      {
        id: 'listen_19_q2',
        type: 'truefalse',
        question: 'The speaker bought shoes at the shopping centre.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'I tried on three pairs but they were all too expensive.',
      },
      {
        id: 'listen_19_q3',
        type: 'mcq',
        question: 'Where did the speaker finally buy the shoes?',
        options: [
          'At the shopping centre',
          'In a small shop near home',
          'Online',
          'At a market',
        ],
        answerIndex: 1,
        quote: 'In the end, I found a nice pair in a small shop near my house.',
      },
    ],
  },
  {
    id: 'listen_20',
    type: 'comprehension',
    level: 'A2',
    topic: 'work',
    title: 'A Hotel Receptionist',
    script:
      'Sarah works as a receptionist at a hotel. She starts work at eight in the morning and finishes at four. She answers the phone, welcomes guests and helps them with their questions. She really enjoys meeting people from different countries.',
    questions: [
      {
        id: 'listen_20_q1',
        type: 'mcq',
        question: 'Where does Sarah work?',
        options: ['At a school', 'At a hospital', 'At an office', 'At a hotel'],
        answerIndex: 3,
        quote: 'Sarah works as a receptionist at a hotel.',
      },
      {
        id: 'listen_20_q2',
        type: 'mcq',
        question: 'What time does Sarah finish work?',
        options: ['At four', 'At five', 'At six', 'At eight'],
        answerIndex: 0,
        quote: 'She starts work at eight in the morning and finishes at four.',
      },
      {
        id: 'listen_20_q3',
        type: 'truefalse',
        question: 'Sarah enjoys meeting people from different countries.',
        options: ['True', 'False'],
        answerIndex: 0,
        quote: 'She really enjoys meeting people from different countries.',
      },
    ],
  },
  {
    id: 'listen_21',
    type: 'comprehension',
    level: 'A2',
    topic: 'education',
    title: 'Our English Class',
    script:
      'Our English class is on Monday and Wednesday from nine to half past ten. The teacher gives us homework every week. We usually practise speaking in pairs and sometimes we watch short videos in English.',
    questions: [
      {
        id: 'listen_21_q1',
        type: 'mcq',
        question: 'How often is the English class?',
        options: ['Twice a week', 'Three times a week', 'Four times a week', 'Every day'],
        answerIndex: 0,
        quote: 'Our English class is on Monday and Wednesday from nine to half past ten.',
      },
      {
        id: 'listen_21_q2',
        type: 'truefalse',
        question: 'The English class is on Monday and Friday.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'Our English class is on Monday and Wednesday from nine to half past ten.',
      },
    ],
  },
  {
    id: 'listen_22',
    type: 'comprehension',
    level: 'A2',
    topic: 'freetime',
    title: 'A Bike Ride',
    script:
      'At weekends I usually go cycling with my friend Mark. We ride along the river for about an hour. After that, we stop at a café and have coffee and cake. It is our favourite weekend activity.',
    questions: [
      {
        id: 'listen_22_q1',
        type: 'mcq',
        question: 'What do the speaker and Mark usually do at weekends?',
        options: ['Go swimming', 'Go running', 'Go cycling', 'Go hiking'],
        answerIndex: 2,
        quote: 'At weekends I usually go cycling with my friend Mark.',
      },
      {
        id: 'listen_22_q2',
        type: 'truefalse',
        question: 'They ride along the river.',
        options: ['True', 'False'],
        answerIndex: 0,
        quote: 'We ride along the river for about an hour.',
      },
      {
        id: 'listen_22_q3',
        type: 'mcq',
        question: 'What do they do after cycling?',
        options: [
          'Go home and have lunch',
          'Have coffee and cake at a café',
          'Go shopping in the town centre',
          'Watch a film at the cinema',
        ],
        answerIndex: 1,
        quote: 'After that, we stop at a café and have coffee and cake.',
      },
    ],
  },

  // ─── A2 GAPFILL (listen_23–listen_26) ──────────────────────────────
  {
    id: 'listen_23',
    type: 'gapfill',
    level: 'A2',
    topic: 'travel',
    script: 'Please fasten your seatbelt. The plane is about to take off.',
    questions: [
      {
        id: 'listen_23_q1',
        type: 'fill',
        question: 'Please ___ your seatbelt. The plane is about to take off.',
        answer: 'fasten',
      },
    ],
  },
  {
    id: 'listen_24',
    type: 'gapfill',
    level: 'A2',
    topic: 'sports',
    script: 'The match was cancelled because of the heavy rain.',
    questions: [
      {
        id: 'listen_24_q1',
        type: 'fill',
        question: 'The match was ___ because of the heavy rain.',
        answer: 'cancelled|canceled',
      },
    ],
  },
  {
    id: 'listen_25',
    type: 'gapfill',
    level: 'A2',
    topic: 'media',
    script: 'I read the news online every morning before I go to work.',
    questions: [
      {
        id: 'listen_25_q1',
        type: 'fill',
        question: 'I read the news ___ every morning before I go to work.',
        answer: 'online',
      },
    ],
  },
  {
    id: 'listen_26',
    type: 'gapfill',
    level: 'A2',
    topic: 'weather',
    script: 'The forecast says it will be cloudy with a chance of showers.',
    questions: [
      {
        id: 'listen_26_q1',
        type: 'fill',
        question: 'The ___ says it will be cloudy with a chance of showers.',
        answer: 'forecast',
      },
    ],
  },

  // ─── B1 DICTATION (listen_27–listen_29) ────────────────────────────
  {
    id: 'listen_27',
    type: 'dictation',
    level: 'B1',
    topic: 'daily',
    script:
      'Even though I set three alarms, I still managed to oversleep this morning.',
    questions: [
      {
        id: 'listen_27_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'Although I set three alarms, I never oversleep in the morning.',
          'Even though I set two alarms, I still managed to oversleep this morning.',
          'Even though I set three alarms, I still managed to be late this morning.',
          'Even though I set three alarms, I still managed to oversleep this morning.',
        ],
        answerIndex: 3,
      },
    ],
  },
  {
    id: 'listen_28',
    type: 'dictation',
    level: 'B1',
    topic: 'family',
    script:
      'My grandparents celebrated their fiftieth wedding anniversary last weekend.',
    questions: [
      {
        id: 'listen_28_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'My grandparents celebrated their fiftieth wedding anniversary last weekend.',
          'My grandparents celebrated their fortieth wedding anniversary last weekend.',
          'My parents celebrated their fiftieth wedding anniversary last weekend.',
          'My grandparents celebrated their fiftieth birthday last weekend.',
        ],
        answerIndex: 0,
      },
    ],
  },
  {
    id: 'listen_29',
    type: 'dictation',
    level: 'B1',
    topic: 'food',
    script:
      'The restaurant was fully booked, so we decided to order takeaway instead.',
    questions: [
      {
        id: 'listen_29_q1',
        type: 'mcq',
        question: 'Which sentence did you hear?',
        options: [
          'The restaurant was fully booked, so we decided to cook at home instead.',
          'The café was fully booked, so we decided to order takeaway instead.',
          'The restaurant was nearly empty, so we decided to order takeaway instead.',
          'The restaurant was fully booked, so we decided to order takeaway instead.',
        ],
        answerIndex: 3,
      },
    ],
  },

  // ─── B1 COMPREHENSION (listen_30–listen_35) ────────────────────────
  {
    id: 'listen_30',
    type: 'comprehension',
    level: 'B1',
    topic: 'shopping',
    title: 'Shopping Online',
    script:
      'More and more people prefer shopping online these days. You can compare prices easily, read customer reviews and have items delivered to your door. However, some people still enjoy going to real shops because they like to try things on before they buy them. Another disadvantage of online shopping is that you sometimes have to wait several days for delivery.',
    questions: [
      {
        id: 'listen_30_q1',
        type: 'mcq',
        question: 'What is one advantage of online shopping mentioned in the recording?',
        options: [
          'You can talk to shop assistants',
          'Items are always cheaper',
          'You can compare prices easily',
          'Delivery is always free',
        ],
        answerIndex: 2,
        quote: 'You can compare prices easily, read customer reviews and have items delivered to your door.',
      },
      {
        id: 'listen_30_q2',
        type: 'truefalse',
        question: 'According to the speaker, delivery always takes several days.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'Another disadvantage of online shopping is that you sometimes have to wait several days for delivery.',
      },
      {
        id: 'listen_30_q3',
        type: 'mcq',
        question: 'What is one disadvantage of online shopping?',
        options: [
          'The websites are difficult to use',
          'You sometimes have to wait for delivery',
          'You cannot return items',
          'It is more expensive',
        ],
        answerIndex: 1,
        quote: 'Another disadvantage of online shopping is that you sometimes have to wait several days for delivery.',
      },
    ],
  },
  {
    id: 'listen_31',
    type: 'comprehension',
    level: 'B1',
    topic: 'work',
    title: 'Working from Home',
    script:
      'In recent years, many companies have allowed their employees to work from home. Some people find it easier to concentrate without the noise of an open-plan office. On the other hand, others miss the social contact with their colleagues. Many firms now offer a hybrid model where employees work from home two or three days a week and come to the office for the rest.',
    questions: [
      {
        id: 'listen_31_q1',
        type: 'mcq',
        question: 'Why do some people prefer working from home?',
        options: [
          'They can concentrate better',
          'They can sleep longer',
          'They earn more money',
          'They don\'t need a computer',
        ],
        answerIndex: 0,
        quote: 'Some people find it easier to concentrate without the noise of an open-plan office.',
      },
      {
        id: 'listen_31_q2',
        type: 'truefalse',
        question: 'In the hybrid model, employees work from home four days a week.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'Many firms now offer a hybrid model where employees work from home two or three days a week and come to the office for the rest.',
      },
      {
        id: 'listen_31_q3',
        type: 'mcq',
        question: 'What is the hybrid model?',
        options: [
          'Working from home every day',
          'A mix of home and office work',
          'Working in the office every day',
          'Working in two different offices',
        ],
        answerIndex: 1,
        quote: 'Many firms now offer a hybrid model where employees work from home two or three days a week and come to the office for the rest.',
      },
    ],
  },
  {
    id: 'listen_32',
    type: 'comprehension',
    level: 'B1',
    topic: 'education',
    title: 'Learning a Language',
    script:
      'Learning a foreign language takes time and patience. Experts say the best way to improve is to practise every day, even if it is only for fifteen minutes. Reading books, listening to podcasts and watching films in the language you are learning can all help. It is also very useful to speak with native speakers whenever you get the chance.',
    questions: [
      {
        id: 'listen_32_q1',
        type: 'mcq',
        question: 'According to the recording, what is the best way to improve?',
        options: [
          'Practise every day',
          'Study for many hours once a week',
          'Only read grammar books',
          'Take expensive courses',
        ],
        answerIndex: 0,
        quote: 'Experts say the best way to improve is to practise every day, even if it is only for fifteen minutes.',
      },
      {
        id: 'listen_32_q2',
        type: 'truefalse',
        question: 'Experts say you need to practise for at least an hour a day.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'Experts say the best way to improve is to practise every day, even if it is only for fifteen minutes.',
      },
      {
        id: 'listen_32_q3',
        type: 'mcq',
        question: 'What is described as very useful?',
        options: [
          'Using a dictionary',
          'Writing essays every day',
          'Speaking with native speakers',
          'Memorising word lists',
        ],
        answerIndex: 2,
        quote: 'It is also very useful to speak with native speakers whenever you get the chance.',
      },
    ],
  },
  {
    id: 'listen_33',
    type: 'comprehension',
    level: 'B1',
    topic: 'health',
    title: "A Good Night's Sleep",
    script:
      'Getting enough sleep is essential for good health. Most adults need between seven and nine hours of sleep each night. If you don\'t sleep well, you may feel tired and find it hard to concentrate during the day. Doctors recommend avoiding screens for at least an hour before bed and keeping your bedroom cool and dark.',
    questions: [
      {
        id: 'listen_33_q1',
        type: 'mcq',
        question: 'How many hours of sleep do most adults need?',
        options: [
          'Five to six hours',
          'Six to seven hours',
          'Seven to nine hours',
          'Nine to eleven hours',
        ],
        answerIndex: 2,
        quote: 'Most adults need between seven and nine hours of sleep each night.',
      },
      {
        id: 'listen_33_q2',
        type: 'truefalse',
        question: 'Doctors recommend keeping your bedroom warm.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'Doctors recommend avoiding screens for at least an hour before bed and keeping your bedroom cool and dark.',
      },
    ],
  },
  {
    id: 'listen_34',
    type: 'comprehension',
    level: 'B1',
    topic: 'travel',
    title: 'A Road Trip in France',
    script:
      'Last summer, we went on a road trip through southern France. We rented a car in Nice and drove along the coast towards Marseille. The scenery was absolutely beautiful, with the blue sea on one side and hills on the other. We stopped in several small villages to try local food and visit markets. The whole trip took about ten days and it was one of the best holidays we have ever had.',
    questions: [
      {
        id: 'listen_34_q1',
        type: 'mcq',
        question: 'Where did they rent a car?',
        options: ['In Paris', 'In Marseille', 'In Lyon', 'In Nice'],
        answerIndex: 3,
        quote: 'We rented a car in Nice and drove along the coast towards Marseille.',
      },
      {
        id: 'listen_34_q2',
        type: 'truefalse',
        question: 'The trip lasted about two weeks.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'The whole trip took about ten days and it was one of the best holidays we have ever had.',
      },
      {
        id: 'listen_34_q3',
        type: 'mcq',
        question: 'What did they do in the small villages?',
        options: [
          'They tried local food and visited markets',
          'They stayed in expensive hotels',
          'They went swimming in the sea',
          'They took cooking lessons',
        ],
        answerIndex: 0,
        quote: 'We stopped in several small villages to try local food and visit markets.',
      },
    ],
  },
  {
    id: 'listen_35',
    type: 'comprehension',
    level: 'B1',
    topic: 'sports',
    title: 'Why People Run',
    script:
      'Running has become one of the most popular forms of exercise worldwide. You don\'t need any special equipment, just a good pair of shoes. Many cities now organise free weekly runs in local parks. Beginners should start slowly and gradually increase their distance. It is important to warm up before you run and stretch afterwards to prevent injuries.',
    questions: [
      {
        id: 'listen_35_q1',
        type: 'mcq',
        question: 'What equipment do you need for running?',
        options: [
          'Special clothes',
          'A fitness tracker',
          'A good pair of shoes',
          'A gym membership',
        ],
        answerIndex: 2,
        quote: "You don't need any special equipment, just a good pair of shoes.",
      },
      {
        id: 'listen_35_q2',
        type: 'truefalse',
        question: 'Many cities organise free runs once a month.',
        options: ['True', 'False'],
        answerIndex: 1,
        quote: 'Many cities now organise free weekly runs in local parks.',
      },
      {
        id: 'listen_35_q3',
        type: 'mcq',
        question: 'Why should you stretch after running?',
        options: [
          'To run faster next time',
          'To prevent injuries',
          'To burn more calories',
          'To improve your breathing',
        ],
        answerIndex: 1,
        quote: 'It is important to warm up before you run and stretch afterwards to prevent injuries.',
      },
    ],
  },

  // ─── B1 GAPFILL (listen_36–listen_40) ──────────────────────────────
  {
    id: 'listen_36',
    type: 'gapfill',
    level: 'B1',
    topic: 'media',
    script:
      'Social media can be a great way to stay connected, but it can also be quite addictive.',
    questions: [
      {
        id: 'listen_36_q1',
        type: 'fill',
        question:
          'Social media can be a great way to stay connected, but it can also be quite ___.',
        answer: 'addictive',
      },
    ],
  },
  {
    id: 'listen_37',
    type: 'gapfill',
    level: 'B1',
    topic: 'weather',
    script:
      'Due to the severe weather warning, all flights from the airport have been delayed.',
    questions: [
      {
        id: 'listen_37_q1',
        type: 'fill',
        question:
          'Due to the severe weather warning, all flights from the airport have been ___.',
        answer: 'delayed',
      },
    ],
  },
  {
    id: 'listen_38',
    type: 'gapfill',
    level: 'B1',
    topic: 'freetime',
    script:
      'She has been learning to play the guitar for about two years. Her teacher says she is making excellent progress.',
    questions: [
      {
        id: 'listen_38_q1',
        type: 'fill',
        question:
          'She has been learning to play the guitar for about two years. Her teacher says she is making excellent ___.',
        answer: 'progress',
      },
    ],
  },
  {
    id: 'listen_39',
    type: 'gapfill',
    level: 'B1',
    topic: 'daily',
    script:
      'I always set my alarm for six thirty, but I have a bad habit of hitting the snooze button.',
    questions: [
      {
        id: 'listen_39_q1',
        type: 'fill',
        question:
          'I always set my alarm for six thirty, but I have a bad ___ of hitting the snooze button.',
        answer: 'habit',
      },
    ],
  },
  {
    id: 'listen_40',
    type: 'gapfill',
    level: 'B1',
    topic: 'family',
    script:
      'My cousin is getting married next month and the whole family has been invited to the ceremony.',
    questions: [
      {
        id: 'listen_40_q1',
        type: 'fill',
        question:
          'My cousin is getting married next month and the whole family has been invited to the ___.',
        answer: 'ceremony',
      },
    ],
  },
];

/** Single sentences, short talks of one person and conversations. */
export const LISTENING_EXERCISES: ListeningExercise[] = [...SHORT, ...TALKS];
