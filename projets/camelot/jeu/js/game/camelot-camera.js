const BASE = {
    x: 15.5,
    y: 23.5,
    z: 17.5
};
export const BASE_DISTANCE = Math.hypot(BASE.x, BASE.y, BASE.z);
export const DEFAULT_VIEW = {
    yaw: Math.atan2(BASE.x, BASE.z),
    pitch: Math.atan2(BASE.y, Math.hypot(BASE.x, BASE.z)),
    zoom: 1.45
};
export const ZOOM_MIN = 0.09;
export const ZOOM_MAX = 2.3;
export const PITCH_MIN = 0.2;
export const PITCH_MAX = 1.45;
export const TARGET_RADIUS = 18;
const clamp = (value, min, max)=>Math.max(min, Math.min(max, value));
const wrap = (angle)=>{
    const turn = Math.PI * 2;
    return (angle % turn + turn) % turn;
};
export const clampView = (view)=>({
        yaw: wrap(view.yaw),
        pitch: clamp(view.pitch, PITCH_MIN, PITCH_MAX),
        zoom: clamp(view.zoom, ZOOM_MIN, ZOOM_MAX)
    });
export function cameraOffset(view) {
    const distance = BASE_DISTANCE * view.zoom;
    return {
        x: distance * Math.cos(view.pitch) * Math.sin(view.yaw),
        y: distance * Math.sin(view.pitch),
        z: distance * Math.cos(view.pitch) * Math.cos(view.yaw)
    };
}
export function groundAxes(view) {
    return {
        right: {
            x: Math.cos(view.yaw),
            z: -Math.sin(view.yaw)
        },
        forward: {
            x: -Math.sin(view.yaw),
            z: -Math.cos(view.yaw)
        }
    };
}
export function dragPan(view, dx, dy, scale = 0.014) {
    const { right, forward } = groundAxes(view), s = scale * view.zoom;
    return {
        x: -right.x * dx * s + forward.x * dy * s,
        z: -right.z * dx * s + forward.z * dy * s
    };
}
export function stickPan(view, x, y, speed) {
    const { right, forward } = groundAxes(view), s = speed * Math.max(0.35, view.zoom / DEFAULT_VIEW.zoom);
    return {
        x: (right.x * x + forward.x * y) * s,
        z: (right.z * x + forward.z * y) * s
    };
}
export const rotateView = (view, dyaw, dpitch = 0)=>clampView({
        ...view,
        yaw: view.yaw + dyaw,
        pitch: view.pitch + dpitch
    });
export const zoomView = (view, factor)=>clampView({
        ...view,
        zoom: view.zoom * factor
    });
export function clampTarget(x, z, radius = TARGET_RADIUS) {
    const length = Math.hypot(x, z);
    return length <= radius ? {
        x,
        z
    } : {
        x: x / length * radius,
        z: z / length * radius
    };
}
export function pinch(view, before, after) {
    const factor = after.distance > 1 ? before.distance / after.distance : 1;
    const turned = rotateView(zoomView(view, clamp(factor, 0.5, 2)), after.angle - before.angle);
    return {
        view: turned,
        pan: dragPan(turned, after.cx - before.cx, after.cy - before.cy)
    };
}
