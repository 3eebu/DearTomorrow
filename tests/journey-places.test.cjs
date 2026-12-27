const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {findPlaces, foldPlace, placeBucket} = require('./load-book-model.cjs')('./journey-places');

function search(query) {
  const file = placeBucket(foldPlace(query))+'.gz';
  const data = fs.readFileSync(path.join(__dirname,'../public/journeys/places',file));
  return findPlaces(JSON.parse(gunzipSync(data)),query);
}

test('City search folds accents, matches aliases and keeps local scripts',()=>{
  for(const [query,expected] of [
    ['sao paulo','São Paulo, Brazil'],['São Paulo Brazil','São Paulo, Brazil'],
    ['München','Munich, Germany'],['لاہور','Lahore, Pakistan'],['東京','Tokyo, Japan'],
    ['Hunza','Karimabad, Pakistan']
  ]) assert.equal(search(query)[0]?.name,expected);
});

test('Exact matches, populations, regions and country qualifiers guide the result order',()=>{
  assert.equal(search('lah')[0].name,'Lahore, Pakistan');
  assert.equal(search('London')[0].zone,'Europe/London');
  assert.equal(search('London Ontario')[0].zone,'America/Toronto');
  assert.equal(search('Springfield IL')[0].name,'Springfield, Illinois, United States');
  assert.equal(search('Paris TX USA')[0].zone,'America/Chicago');
  assert.equal(search('San').length,6);
  assert.equal(search('Unknown village qqqq').length,0);
});
