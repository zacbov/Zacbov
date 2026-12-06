export const flags = {
    light: true,
    ao: true,
    tex: true,
    grade: true,
    exposure: true,
    soft: true,
    fab: true,
    anim: true
};
export const setFlags = (partial)=>{
    Object.assign(flags, partial);
};
