import * as THREE from 'three';
import FAB from '../vendor/fabrique.js';
import { reportOnce } from '../engine/guard.js';
import { flags } from './flags.js';
export const UNITS_PER_METER = 1 / 6.5;
let instance;
export function getFab() {
    if (!flags.fab) return null;
    if (instance === undefined) {
        try {
            instance = FAB.creer(THREE);
        } catch (error) {
            reportOnce('fabrique', error);
            instance = null;
        }
    }
    return instance;
}
export function fabObject(name, options = {}) {
    const fab = getFab();
    if (!fab || !(name in fab.catalogue)) return null;
    try {
        return fab.objet(name, options);
    } catch (error) {
        reportOnce(`fabrique ${name}`, error);
        return null;
    }
}
export function fabEffect(name, options = {}) {
    const fab = getFab();
    if (!fab?.effet) return null;
    try {
        return fab.effet(name, options);
    } catch (error) {
        reportOnce(`fabrique effet ${name}`, error);
        return null;
    }
}
