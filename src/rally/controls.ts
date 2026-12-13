export type ControlMode = 'keyboard' | 'pointer';
// Left and right serve the upright court on portrait screens.
export const movementKeys = new Set(['w', 's', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
/** Only deliberate input changes modes; layout changes and volley resets do not. */
export class PaddleControls {
    mode: ControlMode = 'keyboard';
    private held = new Set<string>();
    private pointerTarget = 285;
    private mouseTravel = 0;
    keyDown(key: string) { key = key.toLowerCase(); if (!movementKeys.has(key))
        return false; this.held.add(key); this.mode = 'keyboard'; this.mouseTravel = 0; return true; }
    keyUp(key: string) { this.held.delete(key.toLowerCase()); }
    pointer(y: number, dx: number, dy: number, pressed = false) { if (this.held.size)
        return false; const travel = Math.hypot(dx, dy); if (!pressed && travel === 0)
        return false; if (this.mode === 'keyboard' && !pressed) {
        this.mouseTravel += travel;
        if (this.mouseTravel < 10)
            return false;
    } this.mode = 'pointer'; this.pointerTarget = Math.max(20, Math.min(550, y)); this.mouseTravel = 0; return true; }
    target(y: number, dt: number) { if (this.mode === 'pointer')
        return this.pointerTarget; const up = this.held.has('w') || this.held.has('arrowup') || this.held.has('arrowleft'); const down = this.held.has('s') || this.held.has('arrowdown') || this.held.has('arrowright'); return y + (Number(down) - Number(up)) * 1000 * dt; }
    rebase(y: number) { this.pointerTarget = y; this.mouseTravel = 0; }
    suspend(y: number) { this.held.clear(); this.rebase(y); }
}
