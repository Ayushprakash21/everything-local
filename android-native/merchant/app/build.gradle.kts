import java.util.Properties
import java.io.FileInputStream

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
}

val keystorePropsFile = rootProject.file("keystore/keystore.properties")
val keystoreProps = Properties()
if (keystorePropsFile.exists()) {
    keystoreProps.load(FileInputStream(keystorePropsFile))
}

android {
    namespace = "com.ayushp0021.everythinglocal.merchant"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.everybazaar.seller"
        minSdk = 24
        targetSdk = 35
        versionCode = 200
        versionName = "2.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    val releaseKeystoreFile = rootProject.file(
        keystoreProps.getProperty("storeFile") ?: "keystore/everythinglocal-release.jks"
    )
    val releaseStorePassword = keystoreProps.getProperty("storePassword") ?: System.getenv("EL_KEYSTORE_PASSWORD")
    val releaseKeyAlias = keystoreProps.getProperty("keyAlias") ?: System.getenv("EL_KEY_ALIAS")
    val releaseKeyPassword = keystoreProps.getProperty("keyPassword") ?: System.getenv("EL_KEY_PASSWORD")
    val hasReleaseSigning = releaseKeystoreFile.exists() &&
        !releaseStorePassword.isNullOrBlank() &&
        !releaseKeyAlias.isNullOrBlank() &&
        !releaseKeyPassword.isNullOrBlank()

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = releaseKeystoreFile
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ""
            buildConfigField("String", "API_BASE_URL", "\"https://everybazaar-api-dev.everything-local.workers.dev/api/\"")
            buildConfigField("String", "IMAGE_BASE_URL", "\"https://everybazaar-api-dev.everything-local.workers.dev\"")
            buildConfigField("String", "ENVIRONMENT", "\"DEBUG\"")
            buildConfigField("Boolean", "ENABLE_HTTP_LOGS", "true")
            buildConfigField("Boolean", "ALLOW_DEBUG_URL_OVERRIDE", "true")
            buildConfigField("Boolean", "IS_DEBUG_NETWORK", "true")
        }
        create("staging") {
            initWith(getByName("debug"))
            matchingFallbacks += listOf("debug")
            buildConfigField("String", "API_BASE_URL", "\"https://everybazaar-api-dev.everything-local.workers.dev/api/\"")
            buildConfigField("String", "IMAGE_BASE_URL", "\"https://everybazaar-api-dev.everything-local.workers.dev\"")
            buildConfigField("String", "ENVIRONMENT", "\"STAGING\"")
            buildConfigField("Boolean", "ENABLE_HTTP_LOGS", "true")
            buildConfigField("Boolean", "ALLOW_DEBUG_URL_OVERRIDE", "false")
            buildConfigField("Boolean", "IS_DEBUG_NETWORK", "false")
            signingConfig = if (hasReleaseSigning) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
        release {
            isMinifyEnabled = false
            buildConfigField("String", "API_BASE_URL", "\"https://everything-local-api.everything-local.workers.dev/api/\"")
            buildConfigField("String", "IMAGE_BASE_URL", "\"https://everything-local-api.everything-local.workers.dev\"")
            buildConfigField("String", "ENVIRONMENT", "\"PRODUCTION\"")
            buildConfigField("Boolean", "ENABLE_HTTP_LOGS", "false")
            buildConfigField("Boolean", "ALLOW_DEBUG_URL_OVERRIDE", "false")
            buildConfigField("Boolean", "IS_DEBUG_NETWORK", "false")
            if (hasReleaseSigning) {
                signingConfig = signingConfigs.getByName("release")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
        freeCompilerArgs += listOf(
            "-opt-in=androidx.compose.material3.ExperimentalMaterial3Api"
        )
    }
}

dependencies {
    implementation(project(":core:common"))
    implementation(project(":core:models"))
    implementation(project(":core:network"))
    implementation(project(":core:authentication"))
    implementation(project(":core:designsystem"))

    val composeBom = platform("androidx.compose:compose-bom:2024.09.00")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    debugImplementation("androidx.compose.ui:ui-tooling")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    implementation("androidx.activity:activity-compose:1.9.2")
    implementation("androidx.navigation:navigation-compose:2.8.0")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.5")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.5")

    // CameraX and ML Kit Barcode Scanner
    implementation("androidx.camera:camera-core:1.3.4")
    implementation("androidx.camera:camera-camera2:1.3.4")
    implementation("androidx.camera:camera-lifecycle:1.3.4")
    implementation("androidx.camera:camera-view:1.3.4")
    implementation("com.google.mlkit:barcode-scanning:17.3.0")

    implementation("io.coil-kt:coil-compose:2.6.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
}
