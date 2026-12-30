/* Who sits across from you when it's the computer. First names people in America know, from all over: the ones everybody grew up with, and the ones from elsewhere that everybody can read and say.
   Later this can depend on where you are: add a list for a country, and pick from that one. */
const Names = (() => {
  const LISTS = { US: `James Mary John Linda Robert Susan Michael Karen David Nancy Tom Betty Joe Ruth Frank Helen Walter Rose George Alice Grace Jack Emma Charlie Lucy Sam Ella Ben Hazel Max Ruby Will Kate Dan Amy Steve Laura Mike Julie Greg Anna Matt Sarah Chris Megan Kevin Rachel Brian Molly Eric Jenny Marcus Denise Andre Tasha Darnell Naomi Isaiah Jasmine Theo Violet Oscar Stella Leo Clara Hank Dolores Earl Pearl Gus Mabel Ray Peggy
    Maria Carlos Sofia Miguel Elena Diego Rosa Luis Carmen Pedro Lucia Mateo Isabel Javier Ana Antonio Marco Gina Luca Bianca Giovanni Francesca Pierre Claire Louis Simone Hans Greta Klaus Heidi Lars Ingrid Erik Astrid Sven Freya Ivan Olga Dmitri Natasha Boris Katya Liam Fiona Sean Bridget Connor Maeve Nikos Sophia Omar Layla Amir Yasmin Ali Leila Raj Priya Sanjay Anita Arjun Maya Kenji Yuki Hiro Naoko Mei Wei Ming Lin Jin Mina Kwame Amara` };
  const list = (land = 'US') => (LISTS[land] || LISTS.US).split(/\s+/).filter(Boolean);
  /* somebody new every time: not one of the last people you met, and never your own name */
  function pick(not = '') { const met = store.get('met', []), me = not.trim().toLowerCase(), all = list(), l = all.filter(n => !met.includes(n) && n.toLowerCase() !== me), n = (l.length ? l : all)[Math.random() * (l.length || all.length) | 0]; store.set('met', [n, ...met].slice(0, 30)); return n }
  return { list, pick };
})();
