// One set of icons and destinations for the translucent controls and journal.
export const tabs={bag:'Pack',field:'Field',buildMenu:'Build',map:'Map',logbook:'Journal',settings:'Options'}
export const keys={KeyB:'bag',KeyI:'bag',KeyF:'field',KeyC:'buildMenu',KeyM:'map',KeyJ:'logbook',KeyV:'body'}
const paths={
 bag:'M9 5V3h6v2M5 10c0-7 14-7 14 0v9q0 2-2 2H7q-2 0-2-2ZM8 21v-7q0-1 1-1h6q1 0 1 1v7M9 16h6',
 field:'M2 19 9 6l4 7 3-5 6 11ZM6 12l3 1 2-2M16 3h.1',
 buildMenu:'M2 11 12 3l10 8M5 10v11h14V10M10 21v-7h4v7',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
 logbook:'M5 4Q5 3 7 3h12v18H7q-2 0-2-2ZM5 18q0-1 2-1h12M9 3v8l2-2 2 2V3',
 settings:'M3 6h3m4 0h11M3 12h10m4 0h4M3 18h4m4 0h10M6 4h4v4H6zM13 10h4v4h-4zM7 16h4v4H7z',
 health:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
 warmth:'M12 2c1 6-6 7-6 13a6 6 0 1 0 12 0l-1-5-3 3q2-6-2-11Z',
 water:'M12 2C10 6 5 11 5 15a7 7 0 1 0 14 0c0-4-5-9-7-13Z',
 food:'M5 3v7q3 4 6 0V3M8 3v18M18 21V3q-5 3-4 11h4',
 rest:'M19 16A9 9 0 0 1 9 4a9 9 0 1 0 10 12Z',
 hunt:'M12 21V11M6 19l6-6 6 6M2 4q0 9 10 9T22 4M7 3q-1 4 2 9M17 3q1 4-2 9',
 fire:'M12 2C10 8 5 9 5 14a7 7 0 0 0 14 0c0-4-3-7-3-7l-2 5Z',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
 tools:'M4 20l9-10-4-4 4-3 8 8-3 3-3-2-9 10Z',
 back:'M20 12H4l7-7m-7 7 7 7',
 next:'M5 8h14l-4-4M19 16H5l4 4',
}
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const groups={
 bag:['body','layers','equipment'],
 field:['hunting','choice','provisions','dog','lake','signs','album'],
 buildMenu:['carpentry','yardTools','projects','power','floorplan','wingPlan','yardPlan','workshop'],
 map:['coast','skiff'],
 logbook:['plans','story','dispatch','watch','traverse','guestbook'],
 settings:['files','review','new','load','recover','install']
}
export function sectionOf(page){
 return Object.keys(tabs).find(k=>page===k||groups[k].includes(page))
}
export function category(id){
 if(['tea','water','snow','berry','herbs','game','fish','crab','jerky','broth','roast','chowder','ration','smoked','jam','meal','beans'].includes(id))return 'Food'
 if(['tools','wool','line','patch','wrap','aid'].includes(id))return 'Gear'
 return 'Materials'
}
export function rankInteractions(options,selected){
 const ranked=options.sort((a,b)=>a.score-b.score)
 return {current:ranked.find(v=>v.key===selected)||ranked[0],ranked}
}
