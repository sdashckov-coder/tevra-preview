const workRates=[[60,36500],[100,36000],[150,35500],[220,35000]];
const materialRates=[[60,19500],[100,19000],[180,18500]];
const workRoom=95000, workBath=180000, workPanorama=3500, workHeight=.14;
const materialRoom=45000, materialBath=155000, materialPanorama=1500, materialHeight=.10;
const propertyRates={new:[0,0],secondary:[1500,500],historic:[3000,1500]};
const demolitionRates={new:[500,0],secondary:[2000,500],historic:[4500,1000]};
function areaRate(area,bands) {
  if(area<=bands[0][0]) return bands[0][1];
  for(let i=1;i<bands.length;i++) {
    const [max,rate]=bands[i], [prevMax,prevRate]=bands[i-1];
    if(area<=max) return prevRate + (rate-prevRate)*(area-prevMax)/(max-prevMax);
  }
  return bands.at(-1)[1];
}
function roundTotal(x) { return Math.round(x/10000)*10000; }
function unit(total,area) { return Math.round(total/area/100)*100; }
export function estimateBreakdown({area,rooms,baths,height,panoramic,property="new",demolition=false}) {
  if(!Number.isFinite(area) || area<10 || area>1000 || !Number.isInteger(rooms) || rooms<0 || rooms>8 || !Number.isInteger(baths) || baths<1 || baths>6 || !['standard','high'].includes(height)) return null;
  if(!Object.hasOwn(propertyRates,property)) return null;
  const [propertyWork,propertyMaterials]=propertyRates[property];
  const [demolitionWork,demolitionMaterials]=demolition?demolitionRates[property]:[0,0];
  const additionalRooms=Math.max(0,rooms-1), additionalBaths=baths-1;
  const tall=height==='high';
  const workVolume=area*areaRate(area,workRates)+additionalRooms*workRoom;
  const ordinaryWork=workVolume*(tall?1+workHeight:1)+(panoramic?area*workPanorama:0);
  const works=Math.ceil((ordinaryWork+additionalBaths*workBath+area*(propertyWork+demolitionWork)-1e-7)/10000)*10000;
  const materialVolume=area*areaRate(area,materialRates)+additionalRooms*materialRoom;
  const rawMaterials=materialVolume*(tall?1+materialHeight:1)+additionalBaths*materialBath+area*(propertyMaterials+demolitionMaterials)+(panoramic?area*materialPanorama:0);
  const materials=roundTotal(rawMaterials);
  return {works,materials,workPerM2:unit(works,area),materialPerM2:unit(materials,area)};
}
