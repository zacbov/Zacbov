const {monde}=require('./sim.js');const G=monde();G.NIVEAUX.forEach(N=>{const e=G.verifierPlan(N);console.log(N.id.padEnd(9),N.plan[0].length+'x'+N.plan.length,e.length?e:'ok')});
