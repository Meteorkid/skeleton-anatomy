// BP3D 242 精细骨骼专属 3D 标志点坐标（直接基于 bp3d_skeleton_242.glb 独立骨网格 raycast / nearest_vertex 采样）
// 文本元数据复用 osteologyPins.js 中的 OSTEOLOGY_PINS，避免重复维护两套中英文描述。

export const BP3D_PIN_POSITIONS = {
  "femur_head_l": {
    "pos": [
      0.2866,
      2.217,
      -0.0152
    ],
    "surface": "nearest_vertex"
  },
  "femur_neck_l": {
    "pos": [
      0.3302,
      2.1593,
      -0.0311
    ],
    "surface": "nearest_vertex"
  },
  "femur_gt_l": {
    "pos": [
      0.7088,
      2.0706,
      -0.0767
    ],
    "surface": "raycast"
  },
  "femur_lt_l": {
    "pos": [
      0.4342,
      1.9158,
      -0.1313
    ],
    "surface": "nearest_vertex"
  },
  "femur_lat_condyle_l": {
    "pos": [
      0.5365,
      0.284,
      -0.0263
    ],
    "surface": "nearest_vertex"
  },
  "femur_med_condyle_l": {
    "pos": [
      0.2729,
      0.2794,
      0.0191
    ],
    "surface": "raycast"
  },
  "humerus_head_l": {
    "pos": [
      0.6873,
      4.763,
      -0.0863
    ],
    "surface": "raycast"
  },
  "humerus_gt_l": {
    "pos": [
      0.9025,
      4.7173,
      -0.1705
    ],
    "surface": "raycast"
  },
  "humerus_lat_epi_l": {
    "pos": [
      1.0291,
      3.4511,
      -0.123
    ],
    "surface": "raycast"
  },
  "humerus_med_epi_l": {
    "pos": [
      0.884,
      3.4511,
      -0.1298
    ],
    "surface": "raycast"
  },
  "humerus_surg_neck_l": {
    "pos": [
      0.9585,
      4.5647,
      -0.1003
    ],
    "surface": "raycast"
  },
  "humerus_deltoid_tub_l": {
    "pos": [
      1.024,
      4.2139,
      -0.105
    ],
    "surface": "raycast"
  },
  "tibia_tuberosity_l": {
    "pos": [
      0.3789,
      -0.0549,
      0.0421
    ],
    "surface": "raycast"
  },
  "tibia_med_malleolus_l": {
    "pos": [
      0.2424,
      -1.465,
      -0.1146
    ],
    "surface": "raycast"
  },
  "tibia_lat_condyle_l": {
    "pos": [
      0.555,
      0.0827,
      -0.0916
    ],
    "surface": "raycast"
  },
  "tibia_med_condyle_l": {
    "pos": [
      0.2069,
      0.0827,
      -0.0929
    ],
    "surface": "raycast"
  },
  "fibula_head_l": {
    "pos": [
      0.6329,
      0.0432,
      -0.1694
    ],
    "surface": "raycast"
  },
  "fibula_lat_malleolus_l": {
    "pos": [
      0.5605,
      -1.5594,
      -0.1914
    ],
    "surface": "raycast"
  },
  "ulna_olecranon_l": {
    "pos": [
      1.0802,
      3.3656,
      -0.2203
    ],
    "surface": "nearest_vertex"
  },
  "ulna_styloid_l": {
    "pos": [
      1.1478,
      2.3017,
      0.0349
    ],
    "surface": "nearest_vertex"
  },
  "radius_styloid_l": {
    "pos": [
      1.3334,
      2.2578,
      0.034
    ],
    "surface": "nearest_vertex"
  },
  "radius_head_l": {
    "pos": [
      1.1897,
      3.3377,
      -0.0829
    ],
    "surface": "nearest_vertex"
  },
  "radius_tuberosity_l": {
    "pos": [
      1.1714,
      3.1836,
      -0.0176
    ],
    "surface": "nearest_vertex"
  },
  "scapula_acromion_l": {
    "pos": [
      0.8319,
      4.9067,
      -0.1565
    ],
    "surface": "raycast"
  },
  "scapula_coracoid_l": {
    "pos": [
      0.6689,
      4.7863,
      -0.001
    ],
    "surface": "nearest_vertex"
  },
  "scapula_spine_l": {
    "pos": [
      0.5626,
      4.7226,
      -0.3332
    ],
    "surface": "raycast"
  },
  "scapula_glenoid_l": {
    "pos": [
      0.7598,
      4.6677,
      -0.1939
    ],
    "surface": "raycast"
  },
  "scapula_inf_angle_l": {
    "pos": [
      0.515,
      4.204,
      -0.422
    ],
    "surface": "nearest_vertex"
  },
  "clavicle_sternal_l": {
    "pos": [
      0.0812,
      4.858,
      0.2375
    ],
    "surface": "raycast"
  },
  "clavicle_acromial_l": {
    "pos": [
      0.7027,
      4.925,
      -0.09
    ],
    "surface": "nearest_vertex"
  },
  "sternum_manubrium": {
    "pos": [
      0.0001,
      4.748,
      0.3586
    ],
    "surface": "raycast"
  },
  "sternum_angle": {
    "pos": [
      -0.0001,
      4.612,
      0.4413
    ],
    "surface": "raycast"
  },
  "sternum_xiphoid": {
    "pos": [
      0,
      4.0268,
      0.5436
    ],
    "surface": "raycast"
  },
  "hip_iliac_crest_l": {
    "pos": [
      0.5751,
      2.94,
      -0.0368
    ],
    "surface": "raycast"
  },
  "hip_asis_l": {
    "pos": [
      0.5628,
      2.6612,
      0.2867
    ],
    "surface": "raycast"
  },
  "hip_ischial_tub_l": {
    "pos": [
      0.3342,
      2.0207,
      -0.2236
    ],
    "surface": "nearest_vertex"
  },
  "hip_pubis_l": {
    "pos": [
      0.1193,
      2.125,
      0.198
    ],
    "surface": "raycast"
  },
  "hip_psis_l": {
    "pos": [
      0.2903,
      2.7128,
      -0.3801
    ],
    "surface": "raycast"
  },
  "sacrum_promontory": {
    "pos": [
      0.0236,
      2.73,
      -0.0956
    ],
    "surface": "nearest_vertex"
  },
  "c7_spinous": {
    "pos": [
      -0.0062,
      5.0848,
      -0.2958
    ],
    "surface": "raycast"
  },
  "cranium_glabella": {
    "pos": [
      0.0005,
      5.9022,
      0.4511
    ],
    "surface": "raycast"
  },
  "cranium_nasion": {
    "pos": [
      0.0005,
      5.7895,
      0.4243
    ],
    "surface": "raycast"
  },
  "cranium_pterion_l": {
    "pos": [
      0.2859,
      5.8697,
      0.1563
    ],
    "surface": "nearest_vertex"
  },
  "cranium_mastoid_l": {
    "pos": [
      0.2475,
      5.612,
      -0.1031
    ],
    "surface": "raycast"
  },
  "cranium_eop": {
    "pos": [
      -0.0002,
      5.8685,
      -0.4847
    ],
    "surface": "raycast"
  },
  "mandible_mental": {
    "pos": [
      -0.0002,
      5.3546,
      0.4232
    ],
    "surface": "raycast"
  },
  "mandible_angle_l": {
    "pos": [
      0.1976,
      5.422,
      0.2088
    ],
    "surface": "raycast"
  },
  "patella_apex_l": {
    "pos": [
      0.4146,
      0.1571,
      0.0737
    ],
    "surface": "raycast"
  },
  "calcaneus_tuberosity_l": {
    "pos": [
      0.3958,
      -1.7542,
      -0.4279
    ],
    "surface": "raycast"
  },
  "mt5_tuberosity_l": {
    "pos": [
      0.5927,
      -1.7867,
      0.0149
    ],
    "surface": "raycast"
  }
}
