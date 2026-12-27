const C=require(process.argv[2]);const o=C.filter(c=>c.population>=4000).map(c=>[c.name,c.country,c.loc.coordinates[1].toFixed(2),c.loc.coordinates[0].toFixed(2),c.population,c.featureCode,c.adminCode]);
require('fs').writeFileSync('w.json',JSON.stringify(o));console.log(C.length,o.length,o.filter(c=>/^(Vienna|Wien|Graz|Tokyo|Munich)/.test(c[0])));
