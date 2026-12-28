'use strict';
const $ = s=>document.querySelector(s);
const main = $('main'), search = $('#search'), modal = $('dialog'), editor = $('#editor');
const esc = v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const money = n=>Number(n).toLocaleString('en-IN',{style:'currency',currency:'INR'});
const date = t=>new Date(t).toLocaleDateString('sv-SE');
const total = list=>list.reduce((s,o)=>s+Math.round(o.total*100),0)/100;
const stage = o=>o.cancelled?'Cancelled':o.stage||'Active';
const live = o=>!o.cancelled && stage(o)!=='Delivered';
const pages = {
 dashboard:['Dashboard','grid'],products:['Products','box-seam'],categories:['Categories','tags'],
 inventory:['Inventory','boxes'],orders:['Orders','cart3'],customers:['Customers','people'],
 suppliers:['Suppliers','truck'],reports:['Sales & Reports','bar-chart'],accounts:['User Management','person-gear'],settings:['Settings','gear']
};
let page, me, csrf, products=[], orders=[], categories=[], contacts=[], accounts=[], timer;
let year = new Date().getFullYear(), start='', end='', report=[], prefs={};
const low = ()=>products.filter(p=>p.stock<=p.threshold);
const people = kind=>contacts.filter(c=>c.kind===kind);
const category = o=>o.categoryName||products.find(p=>p.id===o.productId)?.category?.name||'Uncategorized';
const match = (...values)=>values.join(' ').toLowerCase().includes(search.value.toLowerCase().trim());
const button = (task,label,id='',cls='')=>`<button data-do="${task}" data-id="${id}" class="${cls}">${label}</button>`;
const tag = (name,warning=false)=>`<span class="tag ${warning?'warn':'good'}">${esc(name)}</span>`;
const table = (heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.split('|').map(h=>`<th>${h}</th>`).join('')}</tr></thead>
<tbody>${rows.map(r=>'<tr>'+r.map(x=>`<td>${x}</td>`).join('')+'</tr>').join('')}</tbody></table>
${rows.length?'':'<p class="empty">No matching records</p>'}</div>`;
const panel = (title,body,extra='')=>`<section class="panel"><div class="row"><h2>${title}</h2>${extra}</div>${body}</section>`;
function notify(text) {
  clearTimeout(timer);
  $('#toast').textContent=text;
  $('#toast').hidden=false;
  timer=setTimeout(()=>$('#toast').hidden=true,4000);
}
async function api(path,method='GET',body) {
  const headers = method==='GET'?{}:{'X-CSRF-TOKEN':csrf,'Content-Type':'application/json'};
  const res = await fetch('/api/'+path,{method,headers,body:JSON.stringify(body)});
  if(res.status===401 || res.status===403 || res.redirected) {
    location.replace('/login.html'); throw Error('Sign in again.');
  }
  const data = await res.json().catch(()=>null);
  if(!res.ok) throw Error(data?.message||'Request failed. Check your details and try again.');
  return data;
}
async function refresh() {
  [products,orders,categories,contacts,accounts] = await Promise.all([
    api('products'),api('orders'),api('categories'),api('contacts'),me.admin?api('accounts'):[]
  ]);
  draw();
}
function navigate() {
  const key=location.hash.slice(1);
  page=(Object.hasOwn(pages,key)||key==='low') && (key!=='accounts'||me.admin)?key:'dashboard';
  search.value='';
  search.placeholder='Search '+({dashboard:'products or orders',low:'low stock',accounts:'employees'}[page]||page);
  search.hidden=page==='settings';
  if(matchMedia('(max-width:950px)').matches) document.body.classList.remove('toggle');
  modal.close();
  draw();
  window.scrollTo(0,0);
}
function charts() {
  const months=Array(12).fill(0), groups=new Map();
  orders.filter(o=>!o.cancelled&&new Date(o.placedAt).getFullYear()===year).forEach(o=>{
    months[new Date(o.placedAt).getMonth()]+=o.total;
    groups.set(category(o),(groups.get(category(o))||0)+o.total);
  });
  const years=[...new Set([new Date().getFullYear(),...orders.map(o=>new Date(o.placedAt).getFullYear())])].sort().reverse();
  const options=years.map(y=>`<option ${year===y?'selected':''}>${y}</option>`).join('');
  const max=Math.max(...months,1), x=i=>80+i*48, y=v=>195-v/max*170;
  const labels='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const lines=[0,.25,.5,.75,1].map(r=>`<path d="M80 ${y(max*r)}H608" stroke="#e6edf3"/>
    <text x="72" y="${y(max*r)+4}" text-anchor="end">₹${(r*max).toLocaleString('en-IN',{notation:'compact',maximumFractionDigits:2})}</text>`).join('');
  const points=months.map((v,i)=>x(i)+','+y(v)).join(' ');
  const svg=`<svg viewBox="0 0 640 235" fill="#55677b" font-size="13" role="img" aria-label="Monthly sales in rupees">${lines}
    <polygon points="80,195 ${points} 608,195" fill="#13987913"/>
    <polyline points="${points}" stroke="#08765d" stroke-width="3" fill="none"/>
    ${months.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="5" fill="#079775"><title>${labels[i]} · ${money(v)}</title></circle>
    <text text-anchor="middle" x="${x(i)}" y="221">${labels[i]}</text>`).join('')}</svg>`;
  let pct=0, sum=months.reduce((a,b)=>a+b,0),stops=[];
  const legend=[...groups].sort((a,b)=>b[1]-a[1]).map(([k,v],i)=>{
    const color=['#09866c','#4785ce','#eea43e','#9764ce','#d15e75'][i]||`hsl(${i*137%360} 50% 45%)`;
    stops.push(`${color} ${pct}% ${pct+=v/sum*100}%`);
    return `<div class="legend"><i style="background:${color}"></i>${esc(k)}<b>${money(v)}</b></div>`;
  }).join('');
  return '<div class="grid split">'+panel('Monthly Sales',svg,`<select id="year" style="width:auto" aria-label="Sales year">${options}</select>`)+
    panel('Sales by Category',sum?`<div class="ring" style="background:conic-gradient(${stops.join(',')})"></div>${legend}`:'<p class="empty">No sales for this year</p>')+'</div>';
}
function dashboard() {
  const cards=[['box-seam','Total Products',products.length,'products'],['exclamation-triangle','Low Stock',low().length,'low'],
    ['cart3','Active Orders',orders.filter(live).length,'orders'],['currency-rupee','Order Value',money(total(orders.filter(o=>!o.cancelled))),'reports']];
  return '<div class="grid">'+cards.map(([icon,title,count,url])=>`<a class="stat" style="color:inherit" href="#${url}"><i class="bi bi-${icon}"></i><div><small>${title}</small><b>${count}</b></div></a>`).join('')+'</div>'+
    charts()+'<div class="grid split">'+panel('Recent orders',orderTable(orders.slice(0,5),false),'<a href="#orders">View all →</a>')+
    panel('Low stock',table('Product|Left',low().slice(0,5).map(p=>[esc(p.name),tag(p.stock,true)])),'<a href="#low">View all →</a>')+'</div>';
}
function editButtons(id) {
  return button('edit','Edit',id)+(me.admin?button('delete','Delete',id,'danger'):'');
}
function productTable(list,edit) {
  return table('Product|SKU|Category|Unit price|Stock|Status|'+(edit?'Supplier|':'Threshold|')+'Actions',
    list.filter(p=>match(p.name,p.sku,p.category?.name,p.supplier?.name)).map(p=>[
      esc(p.name),esc(p.sku),esc(p.category?.name||'Uncategorized'),money(p.price),p.stock,
      tag(!p.stock?'Out of stock':p.stock<=p.threshold?'Low stock':'In stock',p.stock<=p.threshold),
      edit?esc(p.supplier?.name||'—'):p.threshold,edit?editButtons(p.id):button('restock','Restock',p.id)]));
}
function orderTable(list,actions=true) {
  return table('Order|Customer|Product|Qty|Total|Status'+(actions?'|Date|Actions':''),
    list.map(o=>['#'+o.id,esc(o.customer),esc(o.item),o.quantity,money(o.total),tag(stage(o),o.cancelled),
      ...(actions?[date(o.placedAt),button('invoice','Invoice',o.id)+(live(o)?
        button('advance',{Active:'Process',Processing:'Ship',Shipped:'Deliver'}[stage(o)],o.id)+button('cancel','Cancel',o.id,'danger'):'')]:[])]));
}
function draw() {
  const name=prefs.name||me.username;
  $('#user').innerHTML=`<b>${esc(name)}</b>${me.admin?'Admin':'Employee'}`;
  $('#avatar').textContent=name.split(/\s+/).map(n=>n[0]).join('').slice(0,2).toUpperCase();
  $('#bell').innerHTML=`<i class="bi bi-bell"></i> ${low().length} low`;
  $('nav').innerHTML=Object.entries(pages).filter(([k])=>me.admin||k!=='accounts').map(([key,[label,icon]])=>
    `<a href="#${key}" class="${key===(page==='low'?'inventory':page)?'active':''}"><i class="bi bi-${icon}"></i>${label}</a>`).join('');
  let title=pages[page]?.[0]||'Low Stock', content='',actions='', sub='';
  const add=label=>button('add','+ Add '+label,'','primary');
  const newOrder=button('order','+ New order','','primary');
  const filtered=orders.filter(o=>match(o.id,o.item,o.customer,stage(o),category(o)));
  switch(page){
    case 'dashboard':
      sub='Welcome back, '+esc(name)+'!';
      actions=button('product','+ Add product')+newOrder;
      content=search.value?panel('Products',productTable(products,false))+panel('Orders',orderTable(filtered)):dashboard();break;
    case 'products': actions=add('product'); content=panel('Product list',productTable(products,true));break;
    case 'inventory': case 'low':
      actions='<a href="#inventory">All stock</a> · <a href="#low">Low stock</a>'+newOrder;
      content=panel('Stock levels',productTable(page==='low'?low():products,false));break;
    case 'categories':
      actions=add('category');
      content=panel('Category list',table('ID|Category name|Description|Products|Actions',categories.filter(c=>match(c.name,c.description))
        .map(c=>[c.id,esc(c.name),esc(c.description),products.filter(p=>p.category?.id===c.id).length,editButtons(c.id)])));break;
    case 'customers':case 'suppliers':
      actions=add(page.slice(0,-1));
      content=panel('Directory',table('Name|Phone|Email|Actions',people(page).filter(c=>match(c.name,c.phone,c.email))
        .map(c=>[esc(c.name),esc(c.phone),esc(c.email),editButtons(c.id)])));break;
    case 'orders':actions=newOrder;content=panel('Order history',orderTable(filtered));break;
    case 'reports':
      report=filtered.filter(o=>!o.cancelled&&(!start||date(o.placedAt)>=start)&&(!end||date(o.placedAt)<=end));
      actions=button('csv','↓ Export CSV','','primary');
      sub='Excludes cancelled orders · Dates use your local time';
      content=panel('Sales',`<div class="actions"><label>From<input type="date" id="from" value="${start}"></label>
        <label>To<input type="date" id="to" value="${end}"></label>${button('reset','Reset')}</div>`+
        (start&&end&&start>end?'<p role="alert">Choose an end date on or after the start date.</p>':'')+
        orderTable(report,false),`<b>${report.length} orders · ${money(total(report))}</b>`);break;
    case 'accounts':
      actions=add('employee');
      sub='Employees can manage stock and orders. Only admins can delete records or manage access.';
      content=panel('Employees',table('Username|Access|Action',accounts.filter(a=>match(a.username)).map(a=>[esc(a.username),tag(a.enabled?'Enabled':'Disabled',!a.enabled),button('access',a.enabled?'Disable':'Enable',a.id)])));break;
    case 'settings':
      sub='Saved for this account on this browser';
      content=panel('Store preferences',`<p>Display name · ${esc(name)}</p><p>Invoice heading · ${esc(prefs.store||'StockDesk')}</p>`,button('settings','Edit preferences'));break;
  }
  main.innerHTML=`<div class="row"><div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${actions}</div></div>${content}`;
}
function input(key,title,value='',attrs='required maxlength="80"',type='text'){
  return `<label>${title}<input name="${key}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
}
const number=(key,title,value,min=0)=>input(key,title,value,`required min="${min}" max="1000000"`,'number');
function select(key,title,items,id,required=true) {
  return `<label>${title}<select name="${key}" ${required?'required':''}><option value="">${required?'Select '+title:'None'}</option>${items.map(x=>`<option value="${x.id}" ${x.id===id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`;
}
function openForm(title,body,save,label='Save'){
  editor.innerHTML=`<h2>${title}</h2>${body}<p role="alert"></p><div class="actions"><button type="button" id="back">Back</button><button class="primary">${label}</button></div>`;
  $('#back').onclick=()=>modal.close();
  editor.onsubmit=async e=>{
    e.preventDefault();
    const submit=editor.querySelector('.primary');
    submit.disabled=true;
    try {
      await save(Object.fromEntries(new FormData(editor)));
      modal.close();
      notify('Saved successfully');
      try{await refresh();}catch{notify('Saved. Refresh the page for the latest records.');}
    }catch(err){editor.querySelector('[role=alert]').textContent=err.message;}
    finally{submit.disabled=false;}
  };
  modal.showModal();
}
function action(task,id){
  const kind=task==='product'?'products':page;
  const path=['customers','suppliers'].includes(kind)?'contacts':kind;
  const row=({products,categories,contacts,accounts}[path]||[]).find(x=>x.id===id)||{};
  const order=orders.find(o=>o.id===id);
  const confirmAction=(title,msg,fn)=>openForm(title,`<p>${esc(msg)}</p>`,fn,'Confirm');
  if(task==='csv') return download();
  if(task==='reset'){start=end=search.value='';return draw();}
  if(task==='settings')return openForm('Preferences',input('name','Display name',prefs.name||me.username)+input('store','Store name',prefs.store||'StockDesk'),data=>{
    localStorage.setItem('stockdesk.'+me.username,JSON.stringify(data));prefs=data;
  });
  if(task==='access')return confirmAction('Change access',row.username,()=>api('accounts/'+id,'PUT',{enabled:!row.enabled}));
  if(task==='delete')return confirmAction('Delete record?',row.name,()=>api(path+'/'+id,'DELETE'));
  if(task==='restock')return openForm('Restock',esc(products.find(p=>p.id===id).name)+number('quantity','Units to add',1,1),
    data=>api('products/'+id+'/restock','POST',data));
  if(task==='cancel'||task==='advance')return confirmAction(task==='cancel'?'Cancel and restore stock?':'Advance this order?','#'+id+' · '+order.item,()=>api('orders/'+id+'/'+task,'POST',{}));
  if(task==='invoice'){
    editor.innerHTML=`<h1>${esc(prefs.store||'StockDesk')}</h1><h2>Invoice #${id} · ${stage(order)}</h2>
      <p>${date(order.placedAt)} · ${esc(order.customer)}</p><hr><h2>${esc(order.item)}</h2>
      <p>${order.quantity} × ${money(order.total/order.quantity)}</p><hr><h2>Total ${money(order.total)}</h2>
      <div class="actions"><button type="button" id="back">Close</button><button type="button" class="primary" id="print">Print / Save PDF</button></div>`;
    $('#back').onclick=()=>modal.close();$('#print').onclick=()=>window.print();modal.showModal();return;
  }
  if(task==='order'){
    const available=products.filter(p=>p.stock>0).map(p=>({...p,name:`${p.name} · ${p.sku} · ${p.stock} left`}));
    if(!available.length)return notify('Add or restock a product first.');
    return openForm('New order',select('productId','Product',available)+
      input('customer','Customer','','required maxlength="80" list="buyers"')+
      `<datalist id="buyers">${people('customers').map(c=>`<option value="${esc(c.name)}"></option>`).join('')}</datalist>`+
      number('quantity','Quantity',1,1),data=>api('orders','POST',data),'Place order');
  }
  const title=(id?'Edit ':'Add ')+({accounts:'employee',categories:'category'}[kind]||kind.slice(0,-1));
  let body=input('name','Name',row.name);
  if(kind==='products'){
    if(!categories.length){location.hash='categories';return notify('Add a category first.');}
    body+=input('sku','SKU',row.sku,'required maxlength="24" pattern="[A-Za-z0-9_\\-]{1,24}"')+
      select('categoryId','Category',categories,row.category?.id)+select('supplierId','Supplier',people('suppliers'),row.supplier?.id,false)+
      input('price','Unit price (₹)',row.price,'required min="0.01" step="0.01" max="9999999999.99"','number')+
      (id?'':number('stock','Opening stock',0))+number('threshold','Low stock threshold',row.threshold??5);
  }else if(kind==='categories')body+=input('description','Description',row.description,'maxlength="255"');
  else if(kind==='accounts')body=input('username','Username','','required minlength="3" maxlength="40"')+input('password','Password (12+ characters)','','required minlength="12" maxlength="72" autocomplete="new-password"','password');
  else body+=input('phone','Phone',row.phone,'maxlength="24"','tel')+input('email','Email',row.email,'maxlength="180"','email');
  openForm(title,body,data=>{
    if(path==='contacts')data.kind=kind;
    if(data.supplierId==='')data.supplierId=null;
    return api(path+(id?'/'+id:''),id?'PUT':'POST',data);
  });
}
function download(){
  const cell=value=>{
    let s=String(value);
    if(/^[\s]*[=+@-]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  const rows=[['Order','Date','Customer','Product','Category','Quantity','Total INR','Status'],
    ...report.map(o=>[o.id,date(o.placedAt),o.customer,o.item,category(o),o.quantity,o.total,stage(o)])];
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download='stockdesk-sales.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function boot(){
  csrf=(await api('csrf')).token;
  $('[name=_csrf]').value=csrf;
  me=await api('me');
  prefs=JSON.parse(localStorage.getItem('stockdesk.'+me.username)||'{}');
  page='dashboard';
  await refresh();
  navigate();
  window.onhashchange=navigate;
  $('#menu').onclick=()=>document.body.classList.toggle('toggle');
  search.oninput=draw;
  main.onclick=e=>{
    const b=e.target.closest('[data-do]');
    if(b)action(b.dataset.do,Number(b.dataset.id));
  };
  main.onchange=e=>{
    const {id,value}=e.target;
    if(id==='year')year=Number(value);
    if(id==='from')start=value;
    if(id==='to')end=value;
    draw();
  };
}
boot().catch(err=>main.textContent=err.message+' Refresh to retry.');
