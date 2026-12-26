// The built game is one file: main.js reads game.js only after the objects have arrived, and that must not cost a second download.
export default { build: { rolldownOptions: { output: { codeSplitting: false } } } }
