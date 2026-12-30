// The Fences: the flak of the Charterlands (first form: the law comes at 08:45). docs/CHARTER-MISSIONS.md, "The Fences"
export class Fence { constructor(job, data) { this.J = job; this.on = !!data; this.side = 'theirs'; this.stretches = []; } update() {} release() {} }
