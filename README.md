# CHEW National Exam CBT Practice

A simple browser-based CBT practice app with three 100-question papers.

## Project structure

- `index.html` contains the page layout.
- `css/style.css` contains all styling.
- `js/questions.js` contains the question bank.
- `js/app.js` contains quiz behavior, shuffling, scoring, and result review.

## Editing questions

Questions are stored in `js/questions.js`. Each option has a `correct` value:

```js
{
  q: "Question text",
  explanation: "Optional note explaining why the answer is correct.",
  options: [
    { text: "Wrong option", correct: false },
    { text: "Correct option", correct: true },
    { text: "Wrong option", correct: false },
    { text: "Wrong option", correct: false }
  ]
}
```

Each question should have exactly one option with `correct: true`.

The `explanation` field is optional. When it is present, it appears in the
answer review after the student submits.

## Running the app

Open `index.html` in a browser. No server or build step is required.
