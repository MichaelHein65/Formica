import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {names,labels} from '../web/trails.js'
import {tanks} from '../web/modules.js'
import english from '../web/en.js'
import {language,setLanguage,t,message,num} from '../web/i18n.js'

test('SwiftUI und Browser verwenden dasselbe Wörterbuch mit allen Orten und Tätigkeiten',()=>{
  const native=JSON.parse(readFileSync(new URL('../Apple/Scene/en.json',import.meta.url),'utf8'))
  assert.deepEqual(native,english,'Nach Änderungen node Apple/prepare.mjs ausführen')
  for(const key of [...Object.values(names),...Object.values(labels),...Object.values(tanks).map(tank=>tank.label)]){
    assert.ok(english[key],key)
  }
  const slots=text=>[...text.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort()
  for(const [key,value] of Object.entries(english))assert.deepEqual(slots(key),slots(value),key)
})

test('Gespeicherte Einträge wechseln die Sprache nur bei der Anzeige',()=>{
  const entries=[
    ['Brut umgelagert · Eikammer (wärmer).','Brood moved · Egg chamber (warmer).'],
    ['Erstmals erkundet · Wiesenarena.','First explored · Meadow arena.'],
    ['3 Arbeiterinnen sind geschlüpft.','3 workers emerged.'],
    ['Die Königin hat ein Ei gelegt.','The queen laid an egg.']
  ]
  setLanguage('en')
  assert.equal(num(2.5),'2.5')
  assert.equal(t('Nr. {0} folgen',7),'Follow worker 7')
  for(const [de,en] of entries)assert.equal(message(de),en)
  assert.equal(message('Unbekannter Eintrag'),'Unbekannter Eintrag')
  setLanguage('unsupported')
  assert.equal(language,'de')
  assert.equal(num(2.5),'2,5')
  for(const [de] of entries)assert.equal(message(de),de)
})
