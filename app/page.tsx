"use client";
import { useEffect, useMemo, useState } from "react";

type DutyType="day"|"oneNight"|"twoNight";
type Employee={id:number;name:string;gender:"Male"|"Female"|"Unspecified";nightEligible:boolean;address:string;phone:string;active:boolean;dutyType?:DutyType;dayTargetOverride?:number;allowConsecutiveNights?:boolean;unavailableDays?:number[];specialNotes?:string};
type Leave={employeeId:number;from:string;to:string;type:string};
type Assignment={date:string;day:Employee[];night:Employee[];lead?:number};
type SavedReport={id:string;month:string;createdAt:string;generated:Assignment[];employees:Employee[]};
const starter=["Mulugeta Hailu","Singsong Addisu","Ruth Alemayehu","Meron Nega","Amanuel Samuel","Geremew Debebe","Abebe Getu","Newaz Nezif","Eyerusalem Markos","Asnaku Arja","Yordanos Melaku","Seid Hassen","Alemayehu Mekonnen","Rahel Shimels","Alazar Worku","Desa Data","Aklilu Kawso","Bisrat Adugna","Ambesaw Simachew"];
const pad=(n:number)=>String(n).padStart(2,"0");
const iso=(d:Date)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fmt=(s:string)=>new Date(s+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"2-digit",month:"short",year:"numeric"});
const download=(name:string,content:string,type:string)=>{const a=document.createElement("a");const url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
const downloadBlob=(name:string,blob:Blob)=>{const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
export default function Home(){
 const [employees,setEmployees]=useState<Employee[]>([]);
 const [leaves,setLeaves]=useState<Leave[]>([]);
 const [month,setMonth]=useState("2026-12");
 const [dayCounts,setDayCounts]=useState([10,10,10,10,10,5,5]); const [nightCount,setNightCount]=useState(2); const [recovery,setRecovery]=useState(1);
 const [generated,setGenerated]=useState<Assignment[]>([]); const [reports,setReports]=useState<SavedReport[]>([]); const [issues,setIssues]=useState<string[]>([]); const [tab,setTab]=useState("roster");
 const [fairnessSelectedIds,setFairnessSelectedIds]=useState<number[]>([]); const [name,setName]=useState(""); const [profileEmployeeId,setProfileEmployeeId]=useState<number>(0); const [profileSearch,setProfileSearch]=useState(""); const [batchSelected,setBatchSelected]=useState<number[]>([]); const [batchGender,setBatchGender]=useState<Employee["gender"]>("Male");
 const [leavePerson,setLeavePerson]=useState(""); const [leaveFrom,setLeaveFrom]=useState(""); const [leaveTo,setLeaveTo]=useState("");
 const [notice,setNotice]=useState("Personnel must be available during assigned monitoring hours. Report cyber incidents to the relevant personnel within 30 minutes. Submit documented daily reports. Incident response personnel coordinate with malware, intrusion and network teams.");
 useEffect(()=>{try{const e=localStorage.getItem("faraqa-employees");setEmployees((e?JSON.parse(e):starter.map((n,i)=>({id:i+1,name:n,gender:"Unspecified",nightEligible:false,address:"",phone:"",active:true}))).map((p:Employee)=>({...p,dutyType:p.dutyType||"day",allowConsecutiveNights:!!p.allowConsecutiveNights||(p.dutyType||"day")==="twoNight",unavailableDays:p.unavailableDays||[]})));setLeaves(JSON.parse(localStorage.getItem("faraqa-leaves")||"[]"));const savedReports=JSON.parse(localStorage.getItem("faraqa-reports")||"[]") as SavedReport[];setReports(savedReports);if(savedReports.length){setGenerated(savedReports[0].generated||[]);setMonth(savedReports[0].month||"2026-12");}}catch{setEmployees([]);setReports([])}},[]);
 useEffect(()=>{if(employees.length)localStorage.setItem("faraqa-employees",JSON.stringify(employees));},[employees]);
 useEffect(()=>{localStorage.setItem("faraqa-leaves",JSON.stringify(leaves));},[leaves]);
 useEffect(()=>{localStorage.setItem("faraqa-reports",JSON.stringify(reports));},[reports]);
 const days=useMemo(()=>Array.from({length:7},(_,i)=>i),[]);
 const eligible=employees.filter(e=>e.active&&e.gender==="Male"&&e.nightEligible);
 const staffingRecommendation=useMemo(()=>{
  const [year,monthNumber]=month.split("-").map(Number);
  const monthEnd=month+"-"+pad(new Date(year,monthNumber,0).getDate());
  const onLeave=new Set(leaves.filter(l=>l.from<=monthEnd&&l.to>=month+"-01").map(l=>l.employeeId));
  const staff=employees.filter(e=>e.active&&!onLeave.has(e.id));
  const nightStaff=staff.filter(e=>e.gender==="Male"&&e.nightEligible);
  const nightCapacity=nightStaff.reduce((sum,e)=>sum+(e.dutyType==="twoNight"?2:1),0);
  const nightSlots=nightCount*7;
  const workloadBudget=Math.max(0,staff.length*5-nightSlots*2);
  const targets=[10,10,10,10,10,5,5];
  const names=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  const ceilings=names.map((_,i)=>{
   const available=staff.filter(e=>!(e.unavailableDays||[]).includes(i)).length;
   const nightAvailable=nightStaff.filter(e=>!(e.unavailableDays||[]).includes(i)).length;
   const recoveryReserve=Math.min(staff.length,nightCount*Math.max(1,recovery+1));
   return Math.max(0,Math.min(available-nightCount,staff.length-recoveryReserve,nightAvailable>=nightCount?available-nightCount:0));
  });
  const recommended=targets.map((target,i)=>Math.min(target,ceilings[i]));
  let total=recommended.reduce((a,b)=>a+b,0);
  while(total>workloadBudget){
   let index=-1;
   for(let i=0;i<recommended.length;i++)if(index<0||recommended[i]>recommended[index])index=i;
   if(index<0||recommended[index]<=0)break;
   recommended[index]--;total--;
  }
  return {staffCount:staff.length,nightEligible:nightStaff.length,nightCapacity,nightSlots,workloadBudget,dayCounts:recommended,totalDayPositions:total,perDayCeiling:names.map((day,i)=>({day,ceiling:ceilings[i],recommended:recommended[i]})),nightRecommended:2,nightFeasible:nightCapacity>=nightSlots};
 },[employees,leaves,month,nightCount,recovery]);
 useEffect(()=>{setDayCounts(staffingRecommendation.dayCounts)},[staffingRecommendation]);
  const configIssues=useMemo(()=>{
   const active=employees.filter(e=>e.active);
   const [year,monthNumber]=month.split("-").map(Number);
   const monthStart=month+"-01";
   const monthEnd=month+"-"+pad(new Date(year,monthNumber,0).getDate());
   const leaveIds=new Set(leaves.filter(l=>l.from<=monthEnd&&l.to>=monthStart).map(l=>l.employeeId));
   const staff=active.filter(e=>!leaveIds.has(e.id));
   const nightStaff=staff.filter(e=>e.gender==="Male"&&e.nightEligible);
   const errors:string[]=[];
   if(!employees.length)return errors;
   if(nightCount<2||nightCount>5||!Number.isInteger(nightCount))errors.push("Night staffing must be between 2 and 5 employees per night.");
   if(recovery<1||!Number.isInteger(recovery))errors.push("Recovery period must be at least 1 full day.");
   const maxDay=Math.max(...dayCounts);
   const weeklyDayDemand=dayCounts.reduce((sum,count)=>sum+count,0);
   const weeklyEquivalentDemand=weeklyDayDemand+(nightCount*7*2);
   if(weeklyEquivalentDemand>staff.length*5)errors.push("Weekly workload exceeds the five-day limit: the schedule requires "+weeklyEquivalentDemand+" equivalent duty days, but "+staff.length+" available employees provide only "+(staff.length*5)+" duty days of capacity. Reduce daily staffing or night staffing, or add available employees.");
   if(staff.length<maxDay+nightCount)errors.push("Insufficient active staff: "+staff.length+" available for the month, but the busiest day needs at least "+(maxDay+nightCount)+" people across day and night shifts.");
   const nightAssignmentCapacity=nightStaff.reduce((sum,e)=>sum+(e.dutyType==="twoNight"?2:1),0);
   if(nightAssignmentCapacity<nightCount*7)errors.push("Night-duty profile capacity is too low: "+nightAssignmentCapacity+" weekly night assignments are permitted by the selected profiles, but "+(nightCount*7)+" are required. Single-night profiles can take 1 night; two-night profiles can take up to 2.");
   const names=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
   names.forEach((day,i)=>{
    const available=staff.filter(e=>!(e.unavailableDays||[]).includes(i)).length;
    const nightAvailable=nightStaff.filter(e=>!(e.unavailableDays||[]).includes(i)).length;
    if(available<dayCounts[i]+nightCount)errors.push(day+": only "+available+" staff available, but "+(dayCounts[i]+nightCount)+" are required across both shifts.");
    if(nightAvailable<nightCount)errors.push(day+": only "+nightAvailable+" night-eligible employee(s) are available for "+nightCount+" night position(s). Review only the unavailable-day restrictions selected for that weekday.");
   });
   // Run the same weekly night/recovery/day-coverage feasibility check while
   // the user is configuring, rather than waiting for Generate to be clicked.
   if(errors.length===0){
    const planned:Employee[][]=Array.from({length:7},()=>[]);
    const loads=new Map<number,number>(staff.map(e=>[e.id,0]));
    const feasible=(day:number):boolean=>{
     if(day===7){
      const remainingDayCapacity=staff.reduce((sum,e)=>sum+Math.max(0,5-((loads.get(e.id)||0)*2)),0);
      if(dayCounts.reduce((sum,count)=>sum+count,0)>remainingDayCapacity)return false;
      for(let i=0;i<7;i++){
       const blocked=new Set<number>();
       for(let back=0;back<=recovery;back++)planned[(i-back+7)%7].forEach(e=>blocked.add(e.id));
       if(staff.filter(e=>!blocked.has(e.id)&&!(e.unavailableDays||[]).includes(i)&&((loads.get(e.id)||0)*2)<5).length<dayCounts[i])return false;
      }
      return true;
     }
     const candidates=nightStaff.filter(e=>!(e.unavailableDays||[]).includes(day)).sort((a,b)=>(loads.get(a.id)||0)-(loads.get(b.id)||0));
     const choose=(from:number,chosen:Employee[]):boolean=>{
      if(chosen.length===nightCount){
       planned[day]=[...chosen];
       chosen.forEach(e=>loads.set(e.id,(loads.get(e.id)||0)+1));
       if(feasible(day+1))return true;
       chosen.forEach(e=>loads.set(e.id,(loads.get(e.id)||0)-1));
       planned[day]=[];
       return false;
      }
      for(let k=from;k<candidates.length;k++){
       const e=candidates[k];
       if((loads.get(e.id)||0)>=(e.dutyType==="twoNight"?2:1))continue;
       const previous=planned.map((list,i)=>list.some(x=>x.id===e.id)?i:-1).filter(i=>i>=0);
       const last=previous[previous.length-1];
       if(last!==undefined){const gap=day-last;const previousWasConsecutive=previous.length>1&&previous[previous.length-2]===last-1;const mayTakeSecond=e.dutyType==="twoNight"&&gap===1&&!previousWasConsecutive;if(gap<=recovery&&!mayTakeSecond)continue;}
       if(day===6&&previous.length&&previous[0]+7-day<=recovery)continue;
       if(choose(k+1,[...chosen,e]))return true;
      }
      return false;
     };
     return choose(0,[]);
    };
    if(!feasible(0))errors.push("No valid weekly arrangement exists with the current staffing, selected unavailable weekdays, and recovery period. Adjust the affected availability, add night-eligible staff, or change shift counts before generating.");
   }
   return errors;
  },[employees,leaves,month,dayCounts,nightCount,recovery]);
 const addEmployee=()=>{if(!name.trim())return;const id=Date.now();setEmployees(list=>[...list,{id,name:name.trim(),gender:"Unspecified",nightEligible:false,address:"",phone:"",active:true,dutyType:"day",allowConsecutiveNights:false,unavailableDays:[]}]);setProfileEmployeeId(id);setProfileSearch("");setName("")};
 const generate=()=>{
  setIssues([]);
  if(configIssues.length)return;
  const fail=(items:string[])=>{setIssues(items);setTab("roster");};
  const active=employees.filter(e=>e.active);
  const maxDayCount=Math.max(...dayCounts);
  if(active.length<maxDayCount+nightCount){fail(["INSUFFICIENT ACTIVE PERSONNEL: "+active.length+" active employees, but the busiest day requires "+maxDayCount+" day-shift staff + "+nightCount+" night-shift staff = "+(maxDayCount+nightCount)+" personnel.",...employees.filter(e=>!e.active).map(e=>e.name+": inactive. Action: activate this employee if available for the roster."),"Action: activate at least "+(maxDayCount+nightCount-active.length)+" additional employee(s), or reduce daily staffing."]);return}
  const [year,monthNumber]=month.split("-").map(Number);
  const monthStart=`${year}-${pad(monthNumber)}-01`;
  const monthEnd=`${year}-${pad(monthNumber)}-${pad(new Date(year,monthNumber,0).getDate())}`;
  const unavailableForMonth=new Set(leaves.filter(l=>l.from<=monthEnd&&l.to>=monthStart).map(l=>l.employeeId));
  const unavailable=active.filter(e=>unavailableForMonth.has(e.id));
  if(unavailable.length){setIssues(["LEAVE OVERLAP: these employees are excluded from the entire repeating weekly pattern for "+month+".",...unavailable.map(e=>e.name+": "+leaves.filter(l=>l.employeeId===e.id&&l.from<=monthEnd&&l.to>=monthStart).map(l=>l.from+" to "+l.to).join("; ")+". Action: correct the leave dates or plan a roster period outside this leave.")]);}
  const staff=active.filter(e=>!unavailableForMonth.has(e.id));
  const weekStart=new Date(year,monthNumber-1,1);
  weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7));
  const weekDates=Array.from({length:7},(_,i)=>{const d=new Date(weekStart);d.setDate(weekStart.getDate()+i);return iso(d)});
  const unavailableDay=(e:Employee,i:number)=>(e.unavailableDays||[]).includes(i);
  const nightPool=staff.filter(e=>e.gender==="Male"&&e.nightEligible);
  const nightByDay:Employee[][]=Array.from({length:7},()=>[]);
  const nightLoad=new Map<number,number>(staff.map(e=>[e.id,0]));
  // Night eligibility grants access; it is not a fixed weekly quota.
  const assignNightDay=(day:number):boolean=>{
   if(day===7)return true;
   const candidates=nightPool.filter(e=>!unavailableDay(e,day)).sort((a,b)=>{
    const load=(nightLoad.get(a.id)||0)-(nightLoad.get(b.id)||0);
    if(load!==0)return load;
    const pa=staff.findIndex(x=>x.id===a.id),pb=staff.findIndex(x=>x.id===b.id);
    return ((pa-day+staff.length)%staff.length)-((pb-day+staff.length)%staff.length);
   });
   const choose=(from:number,chosen:Employee[]):boolean=>{
    if(chosen.length===nightCount){
     nightByDay[day]=[...chosen];
     chosen.forEach(e=>nightLoad.set(e.id,(nightLoad.get(e.id)||0)+1));
     if(assignNightDay(day+1))return true;
     chosen.forEach(e=>nightLoad.set(e.id,(nightLoad.get(e.id)||0)-1));
     nightByDay[day]=[];
     return false;
    }
    for(let k=from;k<candidates.length;k++){
     const e=candidates[k];
     if((nightLoad.get(e.id)||0)>=(e.dutyType==="twoNight"?2:1))continue;
     const previousDays=nightByDay.map((list,i)=>list.some(x=>x.id===e.id)?i:-1).filter(i=>i>=0);
     const last=previousDays[previousDays.length-1];
     if(last!==undefined){
      const gap=day-last;
      const previousWasConsecutive=previousDays.length>1&&previousDays[previousDays.length-2]===last-1;
      const mayTakeSecond=e.dutyType==="twoNight"&&gap===1&&!previousWasConsecutive;
      if(gap<=recovery&&!mayTakeSecond)continue;
     }
     if(day===6){
      const all=[...previousDays,day];
      const first=all[0];
      const wrapGap=first+7-day;
      // Enforce recovery across the Sunday-to-Monday boundary.
       if(wrapGap<=recovery)continue;
     }
     if(unavailableDay(e,day))continue;
     if(choose(k+1,[...chosen,e]))return true;
    }
    return false;
   };
   return choose(0,[]);
  };
  if(!assignNightDay(0)){fail(["NIGHT-DUTY SCHEDULING CONFLICT: eligible employees cannot cover every night while respecting selected unavailable days and mandatory recovery. Review the live configuration warnings, add eligible staff, or adjust nightly staffing or recovery."]);return}
  const dayLoad=new Map<number,number>(staff.map(e=>[e.id,0]));
  const result:Assignment[]=[];
  for(let index=0;index<7;index++){
   const blocked=new Set<number>();
   for(let back=0;back<=recovery;back++){const prior=(index-back+7)%7;nightByDay[prior].forEach(e=>blocked.add(e.id))}
   const candidates=staff.filter(e=>!blocked.has(e.id)&&!unavailableDay(e,index)&&((dayLoad.get(e.id)||0)+(nightLoad.get(e.id)||0)*2)<5).sort((a,b)=>{const totalA=(dayLoad.get(a.id)||0)+(nightLoad.get(a.id)||0)*2;const totalB=(dayLoad.get(b.id)||0)+(nightLoad.get(b.id)||0)*2;if(totalA!==totalB)return totalA-totalB;const dayA=dayLoad.get(a.id)||0;const dayB=dayLoad.get(b.id)||0;if(dayA!==dayB)return dayA-dayB;const posA=staff.findIndex(x=>x.id===a.id);const posB=staff.findIndex(x=>x.id===b.id);return ((posA-index+staff.length)%staff.length)-((posB-index+staff.length)%staff.length)});
   if(candidates.length<dayCounts[index]){const dn=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];const blockedNames=staff.filter(e=>blocked.has(e.id)).map(e=>e.name+" (night-duty recovery)");const unavailableNames=staff.filter(e=>unavailableDay(e,index)).map(e=>e.name+" (unavailable "+dn[index]+")");fail(["DAY-SHIFT COVERAGE CONFLICT on "+dn[index]+": only "+candidates.length+" eligible employee(s) are available for "+dayCounts[index]+" required day positions.","Blocked by night duty/recovery: "+(blockedNames.length?blockedNames.join(", "):"none")+".","Unavailable on "+dn[index]+": "+(unavailableNames.length?unavailableNames.join(", "):"none")+".","Action: review the named employees’ weekday restrictions, night assignments and recovery period, or adjust staffing."]);return}
   const day=candidates.slice(0,dayCounts[index]);
   day.forEach(e=>{dayLoad.set(e.id,(dayLoad.get(e.id)||0)+1)});
   result.push({date:weekDates[index],day,night:nightByDay[index],lead:nightByDay[index][0]?.id});
  }
  setGenerated(result);const saved:SavedReport={id:Date.now().toString(),month,createdAt:new Date().toISOString(),generated:result,employees:[...employees]};setReports(current=>[saved,...current].slice(0,50));setTab("roster");
 };
 const exportCSV=()=>{const rows=[["Date","Shift","Name","Responsible","Address","Phone"]];generated.forEach(a=>{a.day.forEach(e=>rows.push([a.date,"Day",e.name,"",e.address,e.phone]));a.night.forEach(e=>rows.push([a.date,"Night",e.name,e.id===a.lead?"Yes":"",e.address,e.phone]))});download("faraqa-weekly-roster.csv",rows.map(r=>r.map(x=>'"'+String(x??"").replaceAll('"','""')+'"').join(",")).join("\n"),"text/csv")};
 const exportPDF=async(roster:Assignment[]=generated,reportMonth:string=month,reportEmployees:Employee[]=employees)=>{
  if(!roster.length)return;
  const [{default:jsPDF},{default:autoTable}]=await Promise.all([import("jspdf"),import("jspdf-autotable")]);
  const doc=new jsPDF({orientation:"landscape",unit:"mm",format:"a4"});
  const pageWidth=doc.internal.pageSize.getWidth();
  const navy:[number,number,number]=[16,38,63];
  const blue:[number,number,number]=[25,105,190];
  const teal:[number,number,number]=[39,185,169];
  const muted:[number,number,number]=[104,122,140];
  const monthLabel=new Date(reportMonth+"-15T12:00:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"});
  // Compact editorial header: one title, one period line, and no repeated
  // date/personnel rows. Each day is represented by exactly one table row.
  doc.setFillColor(...navy);
  doc.roundedRect(10,9,pageWidth-20,27,3,3,"F");
  doc.setFillColor(...teal);
  doc.roundedRect(10,9,3,27,1.5,1.5,"F");
  doc.setTextColor(255,255,255);
  doc.setFont("helvetica","bold");
  doc.setFontSize(16);
  doc.text("FARAQA",19,20);
  doc.setFont("helvetica","normal");
  doc.setFontSize(8);
  doc.setTextColor(190,211,228);
  doc.text("CYBER MONITORING  /  WEEKLY DUTY ROSTER",19,27);
  doc.setFont("helvetica","bold");
  doc.setFontSize(10);
  doc.setTextColor(255,255,255);
  doc.text(monthLabel.toUpperCase()+"  ·  REPEATING WEEKLY TEMPLATE",pageWidth-17,20,{align:"right"});
  doc.setFont("helvetica","normal");
  doc.setFontSize(7);
  doc.setTextColor(190,211,228);
  doc.text("One row per day  |  Day team  |  Night team  |  Responsible officer",pageWidth-17,27,{align:"right"});
  const dateLabel=(value:string)=>{
   const date=new Date(value+"T12:00:00");
   const day=date.toLocaleDateString("en-GB",{weekday:"short"}).toUpperCase();
   const rest=date.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}).toUpperCase();
   return day+"  ·  "+rest;
  };
  const body=roster.map(a=>[
   dateLabel(a.date),
   a.day.map(e=>e.name).join("\n"),
   a.night.map(e=>e.name).join("\\n"),
   reportEmployees.find(e=>e.id===a.lead)?.name||"—"
  ]);
  autoTable(doc,{
   startY:43,
   head:[["DAY  /  DATE","DAY SHIFT  ·  PERSONNEL","NIGHT SHIFT  ·  PERSONNEL","RESPONSIBLE OFFICER"]],
   body,
   theme:"grid",
   margin:{left:10,right:10,top:43,bottom:12},
   tableWidth:"auto",
   styles:{
    font:"helvetica",
    fontSize:8,
    textColor:[48,66,84],
    cellPadding:{top:4,bottom:4,left:4,right:4},
    overflow:"linebreak",
    lineColor:[225,233,240],
    lineWidth:0.25,
    valign:"middle",
    minCellHeight:13
   },
   headStyles:{
    fillColor:navy,
    textColor:[255,255,255],
    fontStyle:"bold",
    fontSize:7,
    cellPadding:{top:3.5,bottom:3.5,left:4,right:4},
    lineColor:navy
   },
   alternateRowStyles:{fillColor:[246,249,252]},
   columnStyles:{
    0:{cellWidth:39,fontStyle:"bold",textColor:navy},
    1:{cellWidth:112},
    2:{cellWidth:61,textColor:blue},
    3:{cellWidth:65,fontStyle:"bold",textColor:navy,halign:"left"}
   },
   didParseCell:(data:any)=>{
    if(data.section==="body"&&data.column.index===3){
     data.cell.styles.fillColor=[235,246,250];
     data.cell.styles.textColor=navy;
     data.cell.styles.fontStyle="bold";
    }
    if(data.section==="body"&&data.column.index===2){
     data.cell.styles.textColor=blue;
    }
   },
   didDrawPage:()=>{
    const h=doc.internal.pageSize.getHeight();
    doc.setDrawColor(225,233,240);
    doc.line(10,h-9,pageWidth-10,h-9);
    doc.setFont("helvetica","normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...muted);
    doc.text("FARAQA  ·  INTERNAL DUTY ROSTER",10,h-5);
    doc.text("WEEKLY PATTERN  /  "+monthLabel.toUpperCase(),pageWidth-10,h-5,{align:"right"});
   }
  });
  doc.save("FARAQA-roster-"+reportMonth+".pdf");
 };
 const exportWord=async()=>{if(!generated.length)return;const {Document,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,HeadingLevel,AlignmentType,Packer}=await import("docx");const cell=(value:string,bold=false)=>new TableCell({children:[new Paragraph({children:[new TextRun({text:value||"—",bold,size:18})]})],margins:{top:80,bottom:80,left:90,right:90}});const rows=[new TableRow({tableHeader:true,children:["Date","Shift","Personnel","Address","Phone","Role"].map(x=>cell(x,true))})];generated.forEach(a=>{a.day.forEach(e=>rows.push(new TableRow({children:[fmt(a.date),"Day",e.name,e.address||"—",e.phone||"—",""].map(x=>cell(x))})));a.night.forEach(e=>rows.push(new TableRow({children:[fmt(a.date),"Night",e.name,e.address||"—",e.phone||"—",e.id===a.lead?"Responsible officer":""].map(x=>cell(x))})))});const doc=new Document({sections:[{properties:{page:{size:{orientation:"landscape"},margin:{top:900,right:700,bottom:900,left:700}}},children:[new Paragraph({text:"FARAQA — CYBER MONITORING DUTY ROSTER",heading:HeadingLevel.TITLE,alignment:AlignmentType.CENTER}),new Paragraph({text:"Weekly template for "+month+" · repeats every week",alignment:AlignmentType.CENTER}),new Paragraph({text:" "}),new Table({rows,width:{size:100,type:WidthType.PERCENTAGE},columnWidths:[1600,900,1900,2500,1400,1700]}),new Paragraph({text:"Operational notice",heading:HeadingLevel.HEADING_2}),new Paragraph({text:notice})]}]});const blob=await Packer.toBlob(doc);downloadBlob("FARAQA-weekly-roster-"+month+".docx",blob)};
 const totals=generated.flatMap(a=>a.night).reduce((m,e)=>{m.set(e.id,(m.get(e.id)||0)+1);return m},new Map<number,number>());
 const fairnessPool=employees.filter(e=>e.active&&(fairnessSelectedIds.length===0||fairnessSelectedIds.includes(e.id)));
 const fairnessRows=fairnessPool.map(person=>({person,count:generated.reduce((sum,a)=>sum+a.day.filter(e=>e.id===person.id).length+(a.night.filter(e=>e.id===person.id).length*2),0)})).sort((a,b)=>a.count-b.count||a.person.name.localeCompare(b.person.name));
 const fairnessTotal=fairnessRows.reduce((sum,row)=>sum+row.count,0);
 const fairnessGini=fairnessRows.length>1&&fairnessTotal>0?fairnessRows.reduce((sum,a)=>sum+fairnessRows.reduce((inner,b)=>inner+Math.abs(a.count-b.count),0),0)/(2*fairnessRows.length*fairnessTotal):0;
 const fairnessScore=Math.round((1-fairnessGini)*100);
 const fairnessLowest=fairnessRows[0];
 const fairnessHighest=fairnessRows[fairnessRows.length-1];
 const fairnessGap=fairnessHighest&&fairnessLowest?fairnessHighest.count-fairnessLowest.count:0;

 const signOut=async()=>{await fetch("/api/auth/logout",{method:"POST"});window.location.href="/login"};
 return <main className="shell">
  <aside className="sidebar" aria-label="Workspace navigation"><div className="brand"><div className="brandmark">F</div><div><b>FARAQA</b><small>WORKFORCE OPERATIONS</small></div></div><div className="navlabel">WORKSPACE</div>{[["roster","▦","Monthly roster"],["employees","♙","SCHEDULER"],["profiles","◎","Employee profiles"],["leave","◷","Annual leave"],["rules","⚙","Scheduling rules"],["reports","▤","Reports history"]].map(([id,ic,label])=><button key={id} type="button" aria-current={tab===id?"page":undefined} className={tab===id?"nav active":"nav"} onClick={()=>setTab(id)}><span>{ic}</span>{label}</button>)}<div className="sidebottom"><div className="statusdot"/> Local demo workspace <small>Data stays in this browser</small></div></aside>
  <section className="content"><header className="topbar"><div><span className="eyebrow">CYBER MONITORING / OPERATIONS</span><h1>Duty roster management</h1></div><div className="topright"><span className="pill">● Draft workspace</span><div className="avatar" aria-label="Authorized user">A</div><button className="logout-button" type="button" onClick={signOut}>Sign out <span aria-hidden="true">↗</span></button></div></header>
  {tab==="roster"&&<>
  {issues.length>0&&<section className="panel validation-panel" role="alert"><div className="panelhead"><div><h3>Roster validation — action required</h3><p>A hard scheduling constraint failed. Review the issue and adjust the configuration before generating.</p></div><span className="step">VALIDATION</span></div><ol className="validation-list">{issues.map((issue,i)=><li key={i}>{issue}</li>)}</ol><button className="secondary" onClick={()=>setIssues([])}>Dismiss validation</button></section>}
  <div className="metrics roster-metrics"><div className="metric"><span>ACTIVE PERSONNEL</span><b>{employees.filter(e=>e.active).length}</b><small>In employee directory</small></div><div className="metric"><span>NIGHT-ELIGIBLE</span><b>{eligible.length}</b><small>Male staff approved for night duty</small></div><div className="metric"><span>WEEKLY SHIFTS</span><b>{generated.length}</b><small>7-day repeating template</small></div><div className="metric"><span>NIGHT ASSIGNMENTS</span><b>{generated.reduce((n,a)=>n+a.night.length,0)}</b><small>Across one week</small></div></div>
  <section className="panel roster-config-panel"><div className="panelhead"><div><h3>Schedule configuration</h3><p>Set staffing levels and recovery rules for the selected month.</p></div><span className="step">01 / CONFIGURE</span></div><div className="formgrid"><label>Schedule month<input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></label><div className="day-staffing-field"><b>FARAQA recommended day staffing</b><div className="weekday-staffing">{staffingRecommendation.perDayCeiling.map((item,index)=><label key={item.day}><small>{item.day}</small><strong>{item.recommended}</strong><span className="sr-only">Admin approved staffing for {item.day}</span><input aria-label={"Admin approved day staffing for "+item.day} type="number" min="0" max={staffingRecommendation.staffCount} value={dayCounts[index]??item.recommended} onChange={event=>setDayCounts(current=>current.map((value,i)=>i===index?Math.max(0,Math.min(staffingRecommendation.staffCount,Number(event.target.value)||0)):value))}/></label>)}</div><small>FARAQA proposes the figures above. The administrator can adjust each day before generation. Changes are checked against availability, leave, night recovery and the five-unit weekly cap.</small></div><label>Night shift personnel per night<input type="number" min="2" max="5" value={nightCount} onChange={e=>setNightCount(Math.max(2,Math.min(5,Number(e.target.value)||2)))}/><small>Default: 2 · configurable from 2 to 5.</small></label><label>Full recovery days after night duty<input type="number" min="1" max="5" value={recovery} onChange={e=>setRecovery(+e.target.value)}/></label></div><div className="rulehint"><span>✓</span> Workload is capped at 5 equivalent duty days per employee each week: a day shift counts as 1 and a night shift counts as 2. Night staffing defaults to 2 and can be configured from 2 to 5. Unavailable weekdays are optional; night assignees are excluded from the same date’s day shift and receive the configured recovery period.</div><div className="validation-panel" role="status"><div className="panelhead"><div><h3>{configIssues.length?"Configuration needs attention":"Configuration checks"}</h3><p>FARAQA verifies staffing, eligibility, recovery, leave and availability. Advisory fairness concerns do not block generation; only hard scheduling conflicts do.</p></div><span className="step">{configIssues.length?"ACTION REQUIRED":"LIVE CHECK"}</span></div>{configIssues.length?<ol className="validation-list">{configIssues.map((issue,i)=><li key={i}>{issue}</li>)}</ol>:<p>✓ FARAQA recommends {staffingRecommendation.nightRecommended} employees per night and {staffingRecommendation.totalDayPositions} day-shift positions per week ({staffingRecommendation.dayCounts.join(" / ")} Monday–Sunday). Weekly day-workload budget: {staffingRecommendation.workloadBudget} equivalent duty units. {staffingRecommendation.nightFeasible?"Night profile capacity is sufficient.":"Night profile capacity is insufficient; adjust profiles or staffing before generation."} Recommendations are provisional until the detailed weekly feasibility check passes.</p>}<p className="batch-hint">Recommended weekly demand: {staffingRecommendation.totalDayPositions+(nightCount*7*2)} equivalent duty days · Available capacity: {staffingRecommendation.staffCount*5} duty days · Day staffing Monday–Sunday: {staffingRecommendation.dayCounts.join(" / ")} · Night positions: {nightCount*7} · Night-eligible employees: {staffingRecommendation.nightEligible}. Every employee is limited to 5 equivalent duty days.</p></div><button className="primary" disabled={configIssues.length>0} onClick={generate}>✦ Generate weekly roster <span>→</span></button></section>
  <section className="panel roster-output-panel"><div className="panelhead"><div><h3>Generated schedule</h3><p>{generated.length? `${generated.length}-day weekly pattern · repeats throughout ${month}`:"Your seven-day repeating weekly pattern will appear here."}</p></div>{generated.length>0&&<div className="actions"><button className="secondary" onClick={exportCSV}>↓ CSV</button><button className="secondary" onClick={()=>exportPDF()}>↓ Download PDF</button><button className="secondary" onClick={exportWord}>↓ Download Word</button></div>}</div>
  {generated.length===0?<div className="empty"><div>▦</div><b>No roster generated yet</b><span>Choose a month and generate its repeating Monday–Sunday pattern.</span></div>:<div className="tablewrap"><table><thead><tr><th>DATE</th><th>DAY SHIFT</th><th>NIGHT SHIFT</th><th>RESPONSIBLE OFFICER</th></tr></thead><tbody>{generated.map(a=><tr key={a.date}><td><b>{fmt(a.date)}</b><small>{a.date}</small></td><td>{a.day.map(e=><span className="person" key={e.id}>{e.name}</span>)}</td><td>{a.night.map(e=><span className="person night" key={e.id}>{e.name}</span>)}</td><td><span className="lead">{employees.find(e=>e.id===a.lead)?.name||"—"}</span></td></tr>)}</tbody></table></div>}</section>
  {generated.length>0&&<section className="panel fairness-panel"><div className="panelhead"><div><h3>Duty fairness analysis</h3><p>Weekly workload is compared across selected active employees, with each night shift weighted as two duty days.</p></div><span className="step">02 / FAIRNESS</span></div>
   <div className="fairness-layout">
    <div className="fairness-score-card"><div className="fairness-chart" role="img" aria-label={"Duty distribution fairness score: "+fairnessScore+" percent"} style={{background:"conic-gradient(#16866f 0% "+fairnessScore+"%, #e9a45b "+fairnessScore+"% 100%)"}}><div className="fairness-chart-inner"><b>{fairnessScore}%</b><span>FAIRNESS</span></div></div><div className="fairness-score-copy"><b>{fairnessScore>=90?"Well balanced":fairnessScore>=75?"Mostly balanced":fairnessScore>=55?"Needs review":"Uneven distribution"}</b><span>Distribution balance score</span><small>Calculated using equivalent workload: each day shift is 1 duty day and each night shift is 2 duty days.</small></div></div>
    <div className="fairness-findings"><div className="fairness-findings-head"><b>Workload comparison</b><span>{fairnessRows.length} employees · {fairnessTotal} equivalent duty days</span></div>{fairnessRows.length<2?<p className="fairness-empty">Select at least two active employees to compare duty distribution.</p>:<><div className={"fairness-alert"+(fairnessGap<=1?" balanced":"")}><span className="fairness-alert-icon">{fairnessGap<=1?"✓":"!"}</span><div>{fairnessGap<=1?<><b>Duty totals are closely aligned.</b><span>The largest difference is {fairnessGap} duty.</span></>:<><b>{fairnessHighest.person.name} and {fairnessLowest.person.name} have different workloads.</b><span>{fairnessHighest.person.name}: {fairnessHighest.count} equivalent days · {fairnessLowest.person.name}: {fairnessLowest.count} equivalent days · Difference: {fairnessGap}.</span></>}</div></div><div className="fairness-ranking">{fairnessRows.map(row=><div className="fairness-person-row" key={row.person.id}><span>{row.person.name}</span><div className="fairness-bar-track"><i style={{width:(fairnessHighest.count?row.count/fairnessHighest.count*100:0)+"%"}}/></div><b>{row.count}</b></div>)}</div></>}
    </div>
   </div>
   <details className="fairness-select"><summary>Choose employees to compare ({fairnessRows.length} selected)</summary><div className="fairness-select-list">{employees.filter(e=>e.active).map(person=><label key={person.id}><input type="checkbox" checked={fairnessSelectedIds.length===0||fairnessSelectedIds.includes(person.id)} onChange={event=>setFairnessSelectedIds(current=>{const base=current.length?current:employees.filter(e=>e.active).map(e=>e.id);return event.target.checked?[...new Set([...base,person.id])]:base.filter(id=>id!==person.id)})}/>{person.name}</label>)}</div><p>All active employees are included by default. Narrow the comparison to a selected group when needed.</p></details>
   <p className="fairness-footnote">A difference is a review signal, not proof of unfairness. Approved leave, weekday availability, night eligibility and mandatory recovery can explain legitimate workload differences. Review the employee profiles and scheduler settings before changing assignments.</p>
  </section>}
  </>}
  {tab==="reports"&&<section className="panel"><div className="panelhead"><div><h3>Saved reports</h3><p>Generated rosters are saved in this browser and remain available after refreshing this page.</p></div><span className="step">{reports.length} SAVED</span></div>{reports.length===0?<div className="empty"><div>▤</div><b>No saved reports</b><span>Generate a weekly roster to add it to report history.</span></div>:<div className="tablewrap"><table><thead><tr><th>REPORT PERIOD</th><th>GENERATED</th><th>PERSONNEL</th><th></th></tr></thead><tbody>{reports.map(report=><tr key={report.id}><td><b>{new Date(report.month+"-15T12:00:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</b></td><td>{new Date(report.createdAt).toLocaleString()}</td><td>{report.employees.filter(e=>e.active).length} active employees</td><td><button className="secondary" onClick={()=>exportPDF(report.generated,report.month,report.employees)}>↓ Download PDF</button><button className="textbtn danger" onClick={()=>setReports(items=>items.filter(item=>item.id!==report.id))}>Delete</button></td></tr>)}</tbody></table></div>}<p className="batch-hint">Reports are stored locally in this browser, not in a shared cloud database. Clearing browser site data or using another device will not retain this history.</p></section>}
  {tab==="employees"&&<section className="panel"><div className="panelhead"><div><h3>Duty roster scheduler</h3><p>Configure employee gender and day/night duty eligibility for roster generation.</p></div><span className="step">SCHEDULER</span></div><div className="batch-tools"><div className="batch-picker"><details><summary>Select employees ({batchSelected.length})</summary><div className="batch-menu"><label className="batch-option"><input type="checkbox" checked={employees.length>0&&batchSelected.length===employees.length} onChange={event=>setBatchSelected(event.target.checked?employees.map(person=>person.id):[])}/> Select all employees</label>{employees.map(person=><label className="batch-option" key={person.id}><input type="checkbox" checked={batchSelected.includes(person.id)} onChange={event=>setBatchSelected(current=>event.target.checked?[...current,person.id]:current.filter(id=>id!==person.id))}/>{person.name}</label>)}</div></details></div><label className="batch-gender">Set gender for selected<select value={batchGender} onChange={event=>setBatchGender(event.target.value as Employee["gender"])}><option value="Male">Male</option><option value="Female">Female</option><option value="Unspecified">Unspecified</option></select></label><button className="secondary" disabled={!batchSelected.length} onClick={()=>{setEmployees(list=>list.map(person=>{if(!batchSelected.includes(person.id))return person;const nextGender=batchGender;return {...person,gender:nextGender,nightEligible:nextGender==="Male"&&(person.dutyType||"day")!=="day",dutyType:nextGender==="Female"?"day":person.dutyType||"day",allowConsecutiveNights:nextGender==="Male"&&(person.dutyType||"day")==="twoNight"};}));setBatchSelected([])}}>Apply to {batchSelected.length} selected</button><span className="batch-hint">Bulk gender update only. Night-shift eligibility and duty type are configured individually below.</span></div><div className="tablewrap"><table><thead><tr><th>EMPLOYEE</th><th>GENDER</th><th>DUTY ELIGIBILITY</th><th>NIGHT-SHIFT ELIGIBILITY</th><th>STATUS</th></tr></thead><tbody>{employees.map(person=><tr key={person.id}><td><b>{person.name}</b><small>ID: {person.id}</small></td><td><select className="table-select" aria-label={"Set gender for "+person.name} value={person.gender} onChange={event=>{const value=event.target.value as Employee["gender"];setEmployees(list=>list.map(item=>item.id===person.id?{...item,gender:value,nightEligible:value==="Male"&&(item.dutyType||"day")!=="day",dutyType:value==="Female"?"day":item.dutyType||"day",allowConsecutiveNights:value==="Male"&&(item.dutyType||"day")==="twoNight"}:item));}}><option value="Unspecified">Unspecified</option><option value="Male">Male</option><option value="Female">Female</option></select></td><td><select className="table-select" aria-label={"Duty eligibility for "+person.name} value={person.gender==="Female"?"day":(person.dutyType||(person.nightEligible?"oneNight":"day"))} disabled={!person.active||person.gender==="Female"} onChange={event=>{const value=event.target.value as DutyType;setEmployees(list=>list.map(item=>item.id===person.id?{...item,dutyType:value,nightEligible:value!=="day"&&item.gender==="Male",allowConsecutiveNights:value==="twoNight"}:item));}}><option value="day">Day duty only</option><option value="oneNight">Single night duty</option><option value="twoNight">Two consecutive nights</option></select></td><td><label className="inline-check"><input type="checkbox" checked={person.nightEligible} disabled={!person.active||person.gender!=="Male"} onChange={event=>setEmployees(list=>list.map(item=>item.id===person.id?{...item,nightEligible:event.target.checked,dutyType:event.target.checked?(item.dutyType==="twoNight"?"twoNight":"oneNight"):"day"}:item))}/>{!person.active?"Disabled — inactive":person.nightEligible?"Eligible":person.gender==="Female"?"Not eligible — female":"Not eligible"}</label></td><td><span className={person.active?"tag":"tag muted"}>{person.active?"Active":"Inactive"}</span></td></tr>)}</tbody></table></div><p className="batch-hint">Add, activate, deactivate and remove employees in Employee profiles. Each employee's weekly availability and contact details are also managed there.</p></section>}{tab==="profiles"&&<section className="profile-workspace">
  <div className="profile-pagehead"><div><div className="profile-kicker">PERSONNEL MANAGEMENT</div><h2>Employee profiles</h2><p>Manage staff records, contact information and individual availability.</p></div><div className="profile-total"><span className="profile-total-icon">♙</span><span><b>{employees.length}</b><small>Total personnel</small></span></div></div>
  <div className="profile-layout">
   <aside className="profile-directory">
    <div className="profile-directory-head"><div><h3>Personnel directory</h3><p>{employees.filter(person=>person.active).length} active · {employees.length-employees.filter(person=>person.active).length} inactive</p></div><span className="profile-count">{employees.length}</span></div>
    <form className="profile-add" onSubmit={event=>{event.preventDefault();addEmployee()}}><label htmlFor="profile-new-name">Add an employee</label><div className="profile-add-row"><input id="profile-new-name" value={name} onChange={event=>setName(event.target.value)} placeholder="Enter full name" autoComplete="off"/><button className="primary" type="submit" disabled={!name.trim()} aria-label="Add employee">＋ Add</button></div></form>
    <label className="profile-search"><span className="sr-only">Search employees</span><span aria-hidden="true">⌕</span><input value={profileSearch} onChange={event=>setProfileSearch(event.target.value)} placeholder="Search personnel"/></label>
    <div className="profile-people" role="list" aria-label="Employee directory">{employees.filter(person=>person.name.toLowerCase().includes(profileSearch.toLowerCase())).map(person=><button type="button" role="listitem" key={person.id} className={"profile-person"+(person.id===(profileEmployeeId||employees[0]?.id)?" selected":"")} onClick={()=>setProfileEmployeeId(person.id)}><span className="profile-person-avatar">{person.name.split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()}</span><span className="profile-person-info"><b>{person.name}</b><small>{person.gender==="Unspecified"?"Gender not set":person.gender}</small></span><span className={"profile-status"+(person.active?"":" inactive")}>{person.active?"Active":"Inactive"}</span></button>)}
    {employees.filter(person=>person.name.toLowerCase().includes(profileSearch.toLowerCase())).length===0&&<div className="profile-no-results">{employees.length?"No matching employees.":"No employee records yet. Add the first employee above."}</div>}</div>
    <div className="profile-directory-foot">Employee records are stored in this browser.</div>
   </aside>
   <div className="profile-detail">
   {employees.length===0?<div className="profile-empty"><span>♙</span><h3>Your personnel directory is empty</h3><p>Add an employee to start creating their profile.</p></div>:(()=>{const person=employees.find(item=>item.id===(profileEmployeeId||employees[0]?.id));if(!person)return <div className="profile-empty"><h3>No employee selected</h3><p>Choose an employee from the directory.</p></div>;const update=(patch:Partial<Employee>)=>setEmployees(list=>list.map(item=>item.id===person.id?{...item,...patch}:item));return <>
    <div className="profile-detail-head"><div className="profile-identity"><span className="profile-large-avatar">{person.name.split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()}</span><div><div className="profile-kicker">EMPLOYEE RECORD</div><h3>{person.name}</h3><span className={"profile-status"+(person.active?"":" inactive")}>{person.active?"Active employee":"Inactive employee"}</span></div></div><div className="profile-actions"><button className="secondary" onClick={()=>update({active:!person.active})}>{person.active?"Deactivate":"Activate"}</button><button className="textbtn danger" onClick={()=>{if(confirm("Delete "+person.name+" from employee records?")){setEmployees(list=>list.filter(item=>item.id!==person.id));setProfileEmployeeId(0);}}}>Delete profile</button></div></div>
    <section className="profile-card"><div className="profile-card-head"><div><h4>Personal information</h4><p>Identity and contact details for this employee.</p></div><span className="profile-card-icon">◎</span></div><div className="profile-fields"><label>Full name<input value={person.name} onChange={event=>update({name:event.target.value})} placeholder="Employee full name"/></label><label>Gender<select value={person.gender} onChange={event=>{const value=event.target.value as Employee["gender"];update({gender:value,nightEligible:value==="Male"&&(person.dutyType||"day")!=="day",dutyType:value==="Female"?"day":person.dutyType||"day",allowConsecutiveNights:value==="Male"&&(person.dutyType||"day")==="twoNight"})}}><option value="Unspecified">Unspecified</option><option value="Male">Male</option><option value="Female">Female</option></select></label><label className="profile-field-wide">Address<input value={person.address||""} onChange={event=>update({address:event.target.value})} placeholder="Residential / duty address"/></label><label>Phone number<input value={person.phone||""} onChange={event=>update({phone:event.target.value})} placeholder="Contact number" type="tel"/></label><label>Employment status<select value={person.active?"active":"inactive"} onChange={event=>update({active:event.target.value==="active"})}><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div></section>
    <section className="profile-card"><div className="profile-card-head"><div><h4>Availability</h4><p>Mark the weekdays when this employee is unavailable.</p></div><span className="profile-card-icon">◷</span></div><div className="profile-days">{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map((day,index)=><label className={(person.unavailableDays||[]).includes(index)?"unavailable":""} key={day}><input type="checkbox" checked={(person.unavailableDays||[]).includes(index)} onChange={event=>update({unavailableDays:event.target.checked?[...(person.unavailableDays||[]),index]:(person.unavailableDays||[]).filter(value=>value!==index)})}/><span>{day.slice(0,3)}</span></label>)}</div><p className="profile-help">Selected days are treated as unavailable during roster generation. Leave all days clear if there are no weekly restrictions.</p></section>
    <section className="profile-card"><div className="profile-card-head"><div><h4>Special circumstances</h4><p>Record approved exceptions or other relevant personnel notes.</p></div><span className="profile-card-icon">▤</span></div><label className="profile-notes">Profile notes<textarea rows={4} value={person.specialNotes||""} onChange={event=>update({specialNotes:event.target.value})} placeholder="Add relevant notes about individual circumstances..."/></label></section>
    <div className="profile-save-note"><span>✓</span> Changes are saved automatically in this browser. Day and night duty eligibility is configured in Scheduler.</div>
   </>;})()}
   </div>
  </div>
 </section>}{tab==="leave"&&<section className="panel"><div className="panelhead"><div><h3>Annual leave planner</h3><p>Record leave periods. The generator excludes employees on approved leave.</p></div><span className="step">LEAVE MANAGEMENT</span></div><div className="formgrid"><label>Employee<select value={leavePerson} onChange={e=>setLeavePerson(e.target.value)}><option value="">Select employee</option>{employees.map(e=><option value={e.id} key={e.id}>{e.name}</option>)}</select></label><label>Leave starts<input type="date" value={leaveFrom} onChange={e=>setLeaveFrom(e.target.value)}/></label><label>Leave ends<input type="date" value={leaveTo} onChange={e=>setLeaveTo(e.target.value)}/></label></div><button className="primary" onClick={()=>{if(!leavePerson||!leaveFrom||!leaveTo||leaveTo<leaveFrom)return alert("Select an employee and valid leave dates.");setLeaves(v=>[...v,{employeeId:+leavePerson,from:leaveFrom,to:leaveTo,type:"Annual leave"}]);setLeavePerson("");setLeaveFrom("");setLeaveTo("")}}>＋ Add leave period</button><div className="tablewrap"><table><thead><tr><th>EMPLOYEE</th><th>LEAVE FROM</th><th>LEAVE TO</th><th></th></tr></thead><tbody>{leaves.map((l,i)=><tr key={i}><td>{employees.find(e=>e.id===l.employeeId)?.name||"Removed employee"}</td><td>{l.from}</td><td>{l.to}</td><td><button className="textbtn danger" onClick={()=>setLeaves(v=>v.filter((_,j)=>j!==i))}>Remove</button></td></tr>)}</tbody></table></div></section>}
  {tab==="rules"&&<section className="panel"><div className="panelhead"><div><h3>Scheduling rules & report notice</h3><p>Configure the operational notice included with exported schedules.</p></div><span className="step">POLICY</span></div><div className="policylist"><p>✓ The same seven-day roster pattern repeats each week throughout the selected month. FARAQA calculates day-shift staffing separately for each weekday using workforce capacity, leave, night assignments, recovery and the five-unit weekly limit. The historical 10/5 figures are reference targets, not mandatory counts.</p><p>✓ Day shifts are assigned automatically and rotated fairly according to daily staffing needs, availability, and night-duty recovery. Employees do not have fixed weekly day-shift quotas.</p><p>✓ Female employees are assigned day duty only. Male employees must be marked night-eligible before receiving night duty.</p><p>✓ Night staffing starts with FARAQA’s recommendation of 2 employees per night and can be adjusted from 2 to 5. Night eligibility is permission, not a fixed weekly assignment quota.</p><p>✓ A maximum of 2 night shifts per employee is allowed in the weekly pattern. Two consecutive nights are allowed only for employees with the two-night duty profile; all others must observe the configured recovery period.</p><p>✓ Weekday availability settings are optional. Leave all seven days unchecked if the employee is available every day. Only selected weekdays are treated as unavailable.</p><p>✓ Each night shift counts as 2 equivalent duty days and each day shift counts as 1. No employee may exceed 5 equivalent duty days in the weekly pattern. A two-night assignment therefore leaves capacity for at most 1 day shift.</p><p>✓ A night-duty employee cannot work the same date’s day shift or any shift during the configured recovery period. Consecutive nights are allowed only as one two-night pair for an employee configured for two consecutive nights; pairs cannot cross the Sunday-to-Monday boundary.</p><p>✓ Anyone with leave overlapping the selected month is excluded from the entire repeating weekly pattern.</p><p>✓ The first night assignee is marked as responsible officer.</p><p>✓ The generator fills each day-shift position using fair rotation and checks night eligibility, availability, recovery, and staffing coverage.</p></div><label>Operational notice<textarea rows={6} value={notice} onChange={e=>setNotice(e.target.value)}/></label><button className="secondary" onClick={()=>download("faraqa-operational-notice.txt",notice,"text/plain")}>↓ Export notice</button></section>}
  <footer>FARAQA · CYBER MONITORING SCHEDULER <span>Version 1.0 · Browser-local prototype</span></footer></section></main>
}
