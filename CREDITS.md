# Whiteout • animation credits

[Fox](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox) from the Khronos glTF Sample Assets collection supplied the Survey, Walk and Run animations.

- Rig and animations © 2014 tomkranis under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- glTF conversion © 2017 @AsoboStudio and @scurest under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Original model by PixelMannen, 2014, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Whiteout uses its own animal geometry.

The animation curves were sampled, converted to joint angles and relative heights, quantized and retargeted to the fox, Mica and wolf. The adapted curves in gaits.mjs are distributed under CC BY 4.0. Recreate them with `node extract-motion.mjs /path/to/Fox.glb` using the glTF-Binary version at the link above. The game includes the converted tracks for offline use.
