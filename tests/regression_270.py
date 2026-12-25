#!/usr/bin/env python3
"""Regression for release 2.7.0. Requires Playwright/Chromium.
Run against a separately started server:
  TEST_URL=http://localhost:8110/index.html python tests/regression_270.py
Uses a fresh isolated browser context; fixtures never touch the user's browser.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
R=[]
def ck(n,v):R.append((n,bool(v)));print('PASS'if v else 'FAIL',n)
with sync_playwright() as p:
 b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':850},service_workers='block');err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.on('dialog',lambda d:d.accept());pg.goto(os.getenv('TEST_URL','http://localhost:8110/index.html'),wait_until='networkidle')
 def setup(extra=''):
  pg.evaluate('''async()=>{for(const n of ['slots','records','resources','allocations','mistakes','testRuns','finalizations'])await ARASH.clear(n);const d=ARASH.localDate(),cfg=await ARASH.setting();await ARASH.put('settings',{...cfg,id:'main',startDate:d,goal:''});await ARASH.put('resources',{id:'r1',subject:'فیزیک',name:'اول',pages:5,tests:10,createdAt:1});await ARASH.put('resources',{id:'r2',subject:'فیزیک',name:'دوم',pages:10,tests:10,createdAt:2});await ARASH.put('slots',{id:'s',subject:'فیزیک',type:'مطالعه',day:ARASH.dayIndex(d),start:'10:00',end:'11:00',pages:10,tests:0,activeFrom:d});localStorage.removeItem('arash-timer');sessionStorage.removeItem('arash-form-drafts-live');}''')
  if extra:pg.evaluate(extra)
  pg.reload(wait_until='networkidle');pg.wait_for_timeout(150);pg.evaluate("__arashShowPage('dashboard')");pg.wait_for_timeout(150)
 def show(page):pg.evaluate('(p)=>__arashShowPage(p)',page);pg.wait_for_timeout(150)
 def pause(n=150):pg.wait_for_timeout(n)
 def confirm():pg.locator('dialog [data-x=ok]').click();pause()
 def record(n):pg.locator('#todaySlots [data-record=s]').click();pg.locator('dialog #dlgInput').fill(str(n));confirm();pause(150)
 def edit(id,n):show('plan');pg.locator('[data-edit-slot="'+id+'"]').click();pg.locator('dialog [name=pages]').fill(str(n));confirm();pause(150)
 def timerSeed(test=False):
  setup('''async()=>{const s=await ARASH.get('slots','s');await ARASH.put('slots',{...s,type:"%s",pages:%s,tests:%s,resourceId:'r1'});localStorage.setItem('arash-timer',JSON.stringify({slotId:'s',date:ARASH.localDate(),subject:'فیزیک',startedAt:Date.now()-125000,lastActivity:Date.now(),pausedMs:0,pauses:[]}));}'''%('تست'if test else'مطالعه',0 if test else 10,2 if test else 0))
 timerSeed();pg.locator('#focusStop').click();pg.locator('dialog [data-x=cancel]').click();ck('1 cancel end confirmation retains timer',pg.evaluate('!!localStorage.getItem("arash-timer")'))
 pg.locator('#focusStop').click();confirm();pg.locator('dialog [data-x=cancel]').click();pause();ck('1b cancel quantity retains paused timer',pg.evaluate('!!JSON.parse(localStorage.getItem("arash-timer")).pauseStartedAt'))
 pg.locator('#focusStop').click();confirm();pg.locator('dialog #dlgInput').fill('3');confirm();pause(250)
 r=pg.evaluate('()=>ARASH.get("records","s_"+ARASH.localDate())');ck('1c clear only after successful timed save',r['timed'] and r['effectiveMs']>=125000 and pg.evaluate('localStorage.getItem("arash-timer")===null'))
 record(2);r2=pg.evaluate('()=>ARASH.get("records","s_"+ARASH.localDate())');ck('1d ordinary edit retains saved focus time',r2['effectiveMs']==r['effectiveMs'])
 timerSeed(True);pg.locator('#focusStop').click();confirm();ck('2 timed test opens entry without changing page',pg.locator('dialog [name=solved]').count()==1 and pg.locator('#dashboard').get_attribute('class').find('active')>=0);confirm()
 pg.locator('.test-check-overlay [data-confirm]').focus();pg.keyboard.press('Tab');ck('10 focus stays in modal',pg.evaluate('!!document.activeElement.closest(".test-check-overlay")'));pg.keyboard.press('Escape');pause();ck('10b Escape closes selector',pg.locator('.test-check-overlay').count()==0);ck('2b cancel test keeps timer',pg.evaluate('!!localStorage.getItem("arash-timer")'))
 pg.locator('#focusStop').click();confirm();confirm();pg.locator('.test-check-overlay [data-check-all]').click();pg.locator('.test-check-overlay [data-confirm]').click();pause(350);rt=pg.evaluate('()=>ARASH.get("records","s_"+ARASH.localDate())');ck('2c test and time saved together',rt['tests']==2 and rt['timed'] and rt['effectiveMs']>=125000)
 # Repeated future edits
 setup('''async()=>{const d=ARASH.localDate();await ARASH.put('records',{id:'s_'+d,slotId:'s',date:d,subject:'فیزیک',pages:1,status:'partial'});}''');original=pg.evaluate('()=>ARASH.get("records","s_"+ARASH.localDate())');edit('s',8);edit('s',7)
 active=pg.evaluate('''async()=>{let d=new Date();d.setDate(d.getDate()+1);return(await ARASH.all('slots')).filter(s=>ARASH.slotActiveOn(s,ARASH.localDate(d)));}''');ck('3 repeated edits leave exactly one valid successor',len(active)==1 and active[0]['pages']==7);ck('3b today performance unchanged',original==pg.evaluate('()=>ARASH.get("records","s_"+ARASH.localDate())'));ck('UI pending change visible','۷ صفحه' in pg.locator('.pending-plan-note').inner_text())
 # Existing unlinked record is only assigned upon explicit new save
 setup('''async()=>{const d=ARASH.localDate();await ARASH.put('records',{id:'s_'+d,slotId:'s',date:d,subject:'فیزیک',type:'مطالعه',pages:0,tests:0,resourceId:null,status:'missed'});await ARASH.put('records',{id:'untouched',date:'2026-01-01',subject:'شیمی',pages:1,resourceId:null});}''');legacy=pg.evaluate('()=>ARASH.get("records","untouched")');record(3);ck('4 explicit recording attaches empty source',pg.evaluate('async()=>(await ARASH.get("records","s_"+ARASH.localDate())).resourceId')=='r1');ck('4b unrelated legacy record untouched',legacy==pg.evaluate('()=>ARASH.get("records","untouched")'))
 # Atomic validation before writing allocations
 setup();record(8);ck('5 overflow blocked without false save',pg.evaluate('async()=>(await ARASH.all("records")).length')==0);ck('5b resource warning explicit','ظرفیت باقی‌مانده' in pg.locator('#toastHost').inner_text());ck('5c no allocation side effects',pg.evaluate('async()=>(await ARASH.all("allocations")).length')==0);record(5);pg.evaluate('''async()=>{let s=await ARASH.get('slots','s');await ARASH.put('slots',{...s,id:'s2',start:'12:00',end:'13:00'});}''');show('dashboard');ck('5d default advances after source completion','دوم' in pg.locator('#todaySlots [data-record=s2]').locator('xpath=ancestor::div[contains(@class,"item")][1]').inner_text())
 # Snapshot consistency after editing completed makeup
 setup('''async()=>{const d=ARASH.localDate(),s=await ARASH.get('slots','s');await ARASH.put('slots',{...s,id:'mk',isMakeup:true,start:'20:00',end:'21:00',pages:3});await ARASH.put('records',{id:'mk_'+d,slotId:'mk',date:d,subject:'فیزیک',type:'مطالعه',isMakeup:true,plannedPages:3,plannedTests:0,pages:0,makeupCompletedPages:3,status:'done',slotSnapshot:{...s,id:'mk',isMakeup:true,start:'20:00',end:'21:00',pages:3}});await ARASH.put('records',{id:'s_'+d,slotId:'s',date:d,subject:'فیزیک',type:'مطالعه',pages:2,status:'partial'});}''');edit('mk',6);show('dashboard');dt=pg.locator('#todayMakeupSlots .slot-progress-note').inner_text();ck('7 daily counts include makeup',pg.locator('#statPages').inner_text()=='۵');show('calendar');pg.locator('#calendarMakeupSlots .calendar-slot-detail>summary').click();ct=pg.locator('#calendarMakeupSlots .slot-progress-note').inner_text();ck('6 dashboard and calendar snapshots match',dt==ct and '۱۰۰' in dt)
 setup('''async()=>{const d=ARASH.localDate();await ARASH.put('slots',{id:'rv',day:ARASH.dayIndex(d),subject:'فیزیک',type:'مرور',start:'12:00',end:'13:00',tests:1,pages:0,activeFrom:d});await ARASH.put('mistakes',{id:'m',subject:'فیزیک',number:1,chapter:'اول',createdAt:Date.now()-86400000,status:'correct',history:[{kind:'review-correct',reviewSlotId:'rv',reviewDate:d,at:Date.now()}]});}''');ck('8 complete reviews counted',pg.locator('#statDone').inner_text()=='۱' and pg.locator('#todaySlots .item.review.done').count()==1)
 show('settingsRules');pg.locator('#sGoal').fill('پیش‌نویس من');show('dashboard');show('settingsRules');ck('9 drafts survive navigation',pg.locator('#sGoal').input_value()=='پیش‌نویس من');pg.reload(wait_until='networkidle');pause(200);ck('9b drafts recover after reload',pg.locator('#sGoal').input_value()=='پیش‌نویس من')
 show('plan');pg.locator('#pType').select_option('تست');ck('UI only relevant capacity field shown',not pg.locator('#pPages').is_visible() and pg.locator('#pTests').is_visible())
 pg.evaluate('''async()=>{const d=ARASH.localDate();await ARASH.put('slots',{id:'archive',subject:'فیزیک',type:'تست',day:ARASH.dayIndex(d),start:'10:00',end:'11:00',tests:2,inactiveFrom:d,activeFrom:'2026-01-01'});}''');show('mistakes');option=pg.locator('#mSourceSlot option[value=archive]').text_content();ck('11 archived source labeled with validity','آرشیوی' in option and '2026-01-01' in option and 'تا پیش از' in option)
 show('charts');ck('UI secondary analysis collapsible',pg.locator('.analysis-details').count()>=3);pg.locator('[data-jump=chartTrends]').click();ck('UI chart navigation opens details',pg.locator('#chartTrends').is_visible())
 ck('zero browser errors',not err);print(err);b.close()
print(sum(v for _,v in R),'/',len(R));assert all(v for _,v in R)
