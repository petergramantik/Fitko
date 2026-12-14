export const schema: unknown = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:fitko:package:2.0.0",
  "title": "FITKO portable training package v2.0.0",
  "type": "object",
  "properties": {
    "format": {
      "const": "fitko-package"
    },
    "version": {
      "const": "2.0.0"
    },
    "packageId": {
      "type": "string",
      "format": "uuid",
      "pattern": "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$"
    },
    "revision": {
      "type": "integer",
      "minimum": 1,
      "maximum": 2147483647
    },
    "locale": {
      "type": "string",
      "pattern": "^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$"
    },
    "requiredFeatures": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/slug"
      },
      "minItems": 0,
      "maxItems": 100
    },
    "optionalFeatures": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/slug"
      },
      "minItems": 0,
      "maxItems": 100
    },
    "plan": {
      "$ref": "#/$defs/plan"
    },
    "exercises": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/exercise"
      },
      "minItems": 0,
      "maxItems": 100
    },
    "assets": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/asset"
      },
      "minItems": 1,
      "maxItems": 499
    },
    "extensions": {
      "type": "object"
    }
  },
  "required": [
    "format",
    "version",
    "packageId",
    "revision",
    "locale",
    "requiredFeatures",
    "optionalFeatures",
    "plan",
    "exercises",
    "assets"
  ],
  "additionalProperties": false,
  "$defs": {
    "id": {
      "type": "string",
      "pattern": "^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$"
    },
    "slug": {
      "type": "string",
      "pattern": "^[a-z0-9][a-z0-9._-]{0,79}$"
    },
    "asset": {
      "type": "object",
      "properties": {
        "id": {
          "$ref": "#/$defs/id"
        },
        "path": {
          "type": "string",
          "pattern": "^assets/[A-Za-z0-9_-][A-Za-z0-9._-]{0,100}\\.(png|jpg|jpeg|webp|gif|mp4|webm)$"
        },
        "mime": {
          "enum": [
            "image/png",
            "image/jpeg",
            "image/webp",
            "image/gif",
            "video/mp4",
            "video/webm"
          ]
        },
        "bytes": {
          "type": "integer",
          "minimum": 1,
          "maximum": 31457280
        },
        "sha256": {
          "type": "string",
          "pattern": "^[0-9a-f]{64}$"
        },
        "role": {
          "enum": [
            "icon",
            "technique",
            "other"
          ]
        },
        "alt": {
          "type": "string",
          "minLength": 1,
          "maxLength": 1000
        },
        "width": {
          "type": "integer",
          "minimum": 1,
          "maximum": 4096
        },
        "height": {
          "type": "integer",
          "minimum": 1,
          "maximum": 4096
        },
        "credit": {
          "type": "string",
          "minLength": 0,
          "maxLength": 500
        },
        "license": {
          "type": "string",
          "minLength": 0,
          "maxLength": 500
        }
      },
      "required": [
        "id",
        "path",
        "mime",
        "bytes",
        "sha256",
        "role",
        "alt"
      ],
      "additionalProperties": false
    },
    "equipment": {
      "type": "object",
      "properties": {
        "id": {
          "$ref": "#/$defs/id"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 150
        },
        "description": {
          "type": "string",
          "minLength": 0,
          "maxLength": 1000
        },
        "quantity": {
          "type": "integer",
          "minimum": 1,
          "maximum": 1000
        }
      },
      "required": [
        "id",
        "name"
      ],
      "additionalProperties": false
    },
    "technique": {
      "type": "object",
      "properties": {
        "assetId": {
          "$ref": "#/$defs/id"
        },
        "caption": {
          "type": "string",
          "minLength": 1,
          "maxLength": 1000
        },
        "alt": {
          "type": "string",
          "minLength": 1,
          "maxLength": 1000
        }
      },
      "required": [
        "assetId",
        "caption",
        "alt"
      ],
      "additionalProperties": false
    },
    "exercise": {
      "type": "object",
      "properties": {
        "id": {
          "$ref": "#/$defs/id"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 150
        },
        "instruction": {
          "type": "string",
          "minLength": 1,
          "maxLength": 6000
        },
        "equipment": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/id"
          },
          "minItems": 0,
          "maxItems": 100
        },
        "technique": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/technique"
          },
          "minItems": 0,
          "maxItems": 30
        },
        "safetyNotes": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1,
            "maxLength": 1000
          },
          "minItems": 0,
          "maxItems": 30
        },
        "libraryId": {
          "$ref": "#/$defs/id"
        },
        "mediaOmissionReason": {
          "type": "string",
          "minLength": 1,
          "maxLength": 1000
        }
      },
      "required": [
        "id",
        "name",
        "instruction",
        "equipment",
        "technique",
        "safetyNotes"
      ],
      "additionalProperties": false,
      "allOf": [
        {
          "if": {
            "properties": {
              "technique": {
                "maxItems": 0
              }
            }
          },
          "then": {
            "required": [
              "mediaOmissionReason"
            ]
          }
        }
      ]
    },
    "load": {
      "type": "object",
      "properties": {
        "value": {
          "type": "number",
          "minimum": 0,
          "maximum": 100000
        },
        "unit": {
          "enum": [
            "kg-total",
            "kg-per-hand",
            "kg-assistance",
            "kg-landmine-plates",
            "bodyweight",
            "unmeasured"
          ]
        }
      },
      "required": [
        "unit"
      ],
      "additionalProperties": false,
      "allOf": [
        {
          "if": {
            "properties": {
              "unit": {
                "enum": [
                  "kg-total",
                  "kg-per-hand",
                  "kg-assistance",
                  "kg-landmine-plates"
                ]
              }
            }
          },
          "then": {
            "required": [
              "value"
            ]
          }
        }
      ]
    },
    "intensity": {
      "type": "object",
      "properties": {
        "rpe": {
          "type": "number",
          "minimum": 0,
          "maximum": 10
        },
        "rir": {
          "type": "number",
          "minimum": 0,
          "maximum": 10
        },
        "heartRateBpm": {
          "type": "integer",
          "minimum": 20,
          "maximum": 300
        },
        "powerW": {
          "type": "number",
          "minimum": 0,
          "maximum": 10000
        },
        "paceSecPerKm": {
          "type": "number",
          "minimum": 1,
          "maximum": 100000
        }
      },
      "required": [],
      "additionalProperties": false
    },
    "block": {
      "oneOf": [
        {
          "type": "object",
          "properties": {
            "id": {
              "$ref": "#/$defs/id"
            },
            "title": {
              "type": "string",
              "minLength": 1,
              "maxLength": 150
            },
            "phase": {
              "enum": [
                "warmup",
                "work",
                "rest",
                "cooldown"
              ]
            },
            "exerciseId": {
              "$ref": "#/$defs/id"
            },
            "instruction": {
              "type": "string",
              "minLength": 0,
              "maxLength": 6000
            },
            "intensity": {
              "$ref": "#/$defs/intensity"
            },
            "extensions": {
              "type": "object"
            },
            "type": {
              "const": "sets"
            },
            "sets": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100
            },
            "repsMin": {
              "type": "integer",
              "minimum": 1,
              "maximum": 10000
            },
            "repsMax": {
              "type": "integer",
              "minimum": 1,
              "maximum": 10000
            },
            "load": {
              "$ref": "#/$defs/load"
            },
            "restSec": {
              "type": "integer",
              "minimum": 0,
              "maximum": 86400
            }
          },
          "required": [
            "id",
            "type",
            "title",
            "phase",
            "exerciseId",
            "sets",
            "repsMin",
            "repsMax"
          ],
          "additionalProperties": false
        },
        {
          "type": "object",
          "properties": {
            "id": {
              "$ref": "#/$defs/id"
            },
            "title": {
              "type": "string",
              "minLength": 1,
              "maxLength": 150
            },
            "phase": {
              "enum": [
                "warmup",
                "work",
                "rest",
                "cooldown"
              ]
            },
            "exerciseId": {
              "$ref": "#/$defs/id"
            },
            "instruction": {
              "type": "string",
              "minLength": 0,
              "maxLength": 6000
            },
            "intensity": {
              "$ref": "#/$defs/intensity"
            },
            "extensions": {
              "type": "object"
            },
            "type": {
              "const": "timed"
            },
            "durationSec": {
              "type": "integer",
              "minimum": 1,
              "maximum": 86400
            }
          },
          "required": [
            "id",
            "type",
            "title",
            "phase",
            "durationSec"
          ],
          "additionalProperties": false
        },
        {
          "type": "object",
          "properties": {
            "id": {
              "$ref": "#/$defs/id"
            },
            "title": {
              "type": "string",
              "minLength": 1,
              "maxLength": 150
            },
            "phase": {
              "enum": [
                "warmup",
                "work",
                "rest",
                "cooldown"
              ]
            },
            "exerciseId": {
              "$ref": "#/$defs/id"
            },
            "instruction": {
              "type": "string",
              "minLength": 0,
              "maxLength": 6000
            },
            "intensity": {
              "$ref": "#/$defs/intensity"
            },
            "extensions": {
              "type": "object"
            },
            "type": {
              "const": "distance"
            },
            "distanceM": {
              "type": "number",
              "minimum": 0.01,
              "maximum": 10000000
            }
          },
          "required": [
            "id",
            "type",
            "title",
            "phase",
            "distanceM"
          ],
          "additionalProperties": false
        },
        {
          "type": "object",
          "properties": {
            "id": {
              "$ref": "#/$defs/id"
            },
            "title": {
              "type": "string",
              "minLength": 1,
              "maxLength": 150
            },
            "phase": {
              "enum": [
                "warmup",
                "work",
                "rest",
                "cooldown"
              ]
            },
            "exerciseId": {
              "$ref": "#/$defs/id"
            },
            "instruction": {
              "type": "string",
              "minLength": 1,
              "maxLength": 6000
            },
            "intensity": {
              "$ref": "#/$defs/intensity"
            },
            "extensions": {
              "type": "object"
            },
            "type": {
              "const": "manual"
            }
          },
          "required": [
            "id",
            "type",
            "title",
            "phase",
            "instruction"
          ],
          "additionalProperties": false
        },
        {
          "type": "object",
          "properties": {
            "id": {
              "$ref": "#/$defs/id"
            },
            "title": {
              "type": "string",
              "minLength": 1,
              "maxLength": 150
            },
            "phase": {
              "enum": [
                "warmup",
                "work",
                "rest",
                "cooldown"
              ]
            },
            "exerciseId": {
              "$ref": "#/$defs/id"
            },
            "instruction": {
              "type": "string",
              "minLength": 0,
              "maxLength": 6000
            },
            "intensity": {
              "$ref": "#/$defs/intensity"
            },
            "extensions": {
              "type": "object"
            },
            "type": {
              "const": "repeat"
            },
            "repeatCount": {
              "type": "integer",
              "minimum": 1,
              "maximum": 1000
            },
            "blocks": {
              "type": "array",
              "items": {
                "$ref": "#/$defs/block"
              },
              "minItems": 1,
              "maxItems": 2000
            }
          },
          "required": [
            "id",
            "type",
            "title",
            "phase",
            "repeatCount",
            "blocks"
          ],
          "additionalProperties": false
        }
      ]
    },
    "variant": {
      "type": "object",
      "properties": {
        "id": {
          "$ref": "#/$defs/id"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 150
        },
        "description": {
          "type": "string",
          "minLength": 0,
          "maxLength": 6000
        },
        "estimatedDurationSec": {
          "type": "integer",
          "minimum": 1,
          "maximum": 604800
        },
        "blocks": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/block"
          },
          "minItems": 1,
          "maxItems": 2000
        }
      },
      "required": [
        "id",
        "name",
        "blocks"
      ],
      "additionalProperties": false
    },
    "feedback": {
      "type": "object",
      "properties": {
        "id": {
          "$ref": "#/$defs/id"
        },
        "label": {
          "type": "string",
          "minLength": 1,
          "maxLength": 150
        },
        "type": {
          "enum": [
            "number",
            "boolean",
            "text"
          ]
        },
        "min": {
          "type": "number",
          "minimum": -1000000000.0,
          "maximum": 1000000000.0
        },
        "max": {
          "type": "number",
          "minimum": -1000000000.0,
          "maximum": 1000000000.0
        },
        "unit": {
          "type": "string",
          "minLength": 0,
          "maxLength": 80
        }
      },
      "required": [
        "id",
        "label",
        "type"
      ],
      "additionalProperties": false,
      "allOf": [
        {
          "if": {
            "properties": {
              "type": {
                "const": "number"
              }
            }
          },
          "then": {
            "required": [
              "min",
              "max"
            ]
          }
        }
      ]
    },
    "plan": {
      "type": "object",
      "properties": {
        "id": {
          "$ref": "#/$defs/id"
        },
        "name": {
          "type": "string",
          "minLength": 1,
          "maxLength": 150
        },
        "sport": {
          "$ref": "#/$defs/slug"
        },
        "category": {
          "$ref": "#/$defs/slug"
        },
        "scheduleMode": {
          "enum": [
            "regular",
            "one-off"
          ]
        },
        "iconAssetId": {
          "$ref": "#/$defs/id"
        },
        "description": {
          "type": "string",
          "minLength": 0,
          "maxLength": 10000
        },
        "goals": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1,
            "maxLength": 1000
          },
          "minItems": 0,
          "maxItems": 30
        },
        "equipment": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/equipment"
          },
          "minItems": 0,
          "maxItems": 100
        },
        "safetyNotes": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1,
            "maxLength": 1000
          },
          "minItems": 0,
          "maxItems": 30
        },
        "variants": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/variant"
          },
          "minItems": 1,
          "maxItems": 30
        },
        "author": {
          "type": "string",
          "minLength": 0,
          "maxLength": 150
        },
        "license": {
          "type": "string",
          "minLength": 0,
          "maxLength": 500
        },
        "tags": {
          "type": "array",
          "items": {
            "type": "string",
            "minLength": 1,
            "maxLength": 80
          },
          "minItems": 0,
          "maxItems": 50
        },
        "recommendedFrequency": {
          "type": "string",
          "minLength": 0,
          "maxLength": 500
        },
        "feedback": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/feedback"
          },
          "minItems": 0,
          "maxItems": 50
        }
      },
      "required": [
        "id",
        "name",
        "sport",
        "category",
        "scheduleMode",
        "iconAssetId",
        "description",
        "goals",
        "equipment",
        "safetyNotes",
        "variants"
      ],
      "additionalProperties": false
    }
  }
};
