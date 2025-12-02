export const IonLogGroups = {
    logFileMetadata: { key: "gLogFileMetadata" },
    actuatorState: { key: "gActuatorState" },
    rangeSensor: { key: "gRangeSensor" },
    cohSensor: { key: "gCOHSensor" },
    slotSensor: { key: "gSlotSensor" },
    shelfSensor: { key: "gShelfSensor" },
    positionEstimate: { key: "gPositionEstimate" },
    velocityEstimate: { key: "gVelocityEstimate" },
    aggregateLineSensor: { key: "gAggregateLineSensor" },
    lineSensorReflectance: { key: "gLineSensorReflectance" },
    aggregateCaseEstimate: { key: "gAggregateCaseEstimate" },
    caseEstimateCommand: { key: "gCaseEstimateCommand" },
    velocityController: { key: "gVelocityController" },
    velocityControllerComponent: {
        key: "gVelocityControllerComponent",
    },
    stateEstimatorComponent: {
        key: "gStateEstimatorComponent",
    },
    botPropertiesEstimateComponent: {
        key: "gBotPropertiesEstimateComponent",
    },
    casterPose: { key: "gCasterPose" },
    botVoltage: { key: "gBotVoltage" },
    diagnosticMessage: { key: "gDiagnosticMessage" },
    hardwareStatusDiagnosticData: {
        key: "gHardwareStatusDiagnosticData",
    },
    positionControllerService: { key: "gPositionControllerService" },
    taskProfile: { key: "gTaskProfile" },
    taskProfileEvent: { key: "gTaskProfileEvent" },
    odometry: { key: "gOdometry" },
    velocityInnovation: { key: "gVelocityInnovation" },
    textLog: { key: "gTextLog" },
    unscentedKalmanFilterStats: {
        key: "gUnscentedKalmanFilterStats",
    },
    staticEstimateInput: { key: "gStaticEstimateInput" },
    staticEstimateOutput: { key: "gStaticEstimateOutput" },
    caseMotionMonitorTrackUpdate: {
        key: "gCaseMotionMonitorTrackUpdate",
    },
    threadRuntimeStats: { key: "gThreadRuntimeStats" },
} as const;

// ---- Strong types ----

// human-friendly key: "logFileMetadata" | "actuatorState" | ...
export type IonLogGroupName = keyof typeof IonLogGroups;

// raw Ion group key: "gLogFileMetadata" | "gActuatorState" | ...
export type IonLogGroupKey = (typeof IonLogGroups)[IonLogGroupName]["key"];

// optional helper arrays if you want them:

export const ION_LOG_GROUP_NAMES = Object.keys(IonLogGroups) as IonLogGroupName[];

export const ION_LOG_GROUP_KEYS: IonLogGroupKey[] = ION_LOG_GROUP_NAMES.map((name) => IonLogGroups[name].key);
