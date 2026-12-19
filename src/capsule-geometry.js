import * as T from 'three';

// Measure transformed vertices, not the rotated bounding-box corners.
export function capsuleProfile(object,coordinateRoot=null){
 object.updateWorldMatrix(true,true);const inverse=coordinateRoot?coordinateRoot.matrixWorld.clone().invert():new T.Matrix4(),points=[];
 object.traverse(mesh=>{if(!mesh.isMesh)return;const position=mesh.geometry.attributes.position,matrix=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);for(let i=0;i<position.count;i++)points.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix));});
 const box=new T.Box3().setFromPoints(points),center=box.getCenter(new T.Vector3()),height=box.max.y-box.min.y;
 const radiusAt=y=>{const r=points.filter(p=>Math.abs(p.y-y)<=height*.04+.0001).map(p=>Math.hypot(p.x-center.x,p.z-center.z)).sort((a,b)=>a-b);return r[Math.floor((r.length-1)*.98)]||Math.max(box.max.x-box.min.x,box.max.z-box.min.z)*.5;};
 return {box,center,height,topRadius:radiusAt(box.max.y),bottomRadius:radiusAt(box.min.y)};
}

// A real tapered sidewall and two thin seals, kept in a single capsule assembly.
export function splitShellSides(source){
 const geometry=source.clone(),indices=geometry.index?.array||Array.from({length:geometry.attributes.position.count},(_,i)=>i),position=geometry.attributes.position,side=[],rim=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3();
 for(let i=0;i<indices.length;i+=3){const face=[indices[i],indices[i+1],indices[i+2]],ny=normal.crossVectors(b.fromBufferAttribute(position,face[1]).sub(a.fromBufferAttribute(position,face[0])),c.fromBufferAttribute(position,face[2]).sub(a)).normalize().y;(Math.abs(ny)<.65?side:rim).push(...face);}
 geometry.setIndex([...side,...rim]);geometry.clearGroups();geometry.addGroup(0,side.length,0);geometry.addGroup(side.length,rim.length,1);return geometry;
}
