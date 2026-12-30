// needs: vue@3
import { isVue3, ref } from 'vue-demi';
assert.equal(isVue3, true);
assert.equal(ref(1).value, 1);
