package com.ayushp0021.everythinglocal.delivery

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import com.ayushp0021.everythinglocal.core.authentication.SessionManager
import com.ayushp0021.everythinglocal.core.common.AppEnvironment
import com.ayushp0021.everythinglocal.core.common.EnvironmentConfig
import com.ayushp0021.everythinglocal.core.designsystem.ImageUrlResolver
import com.ayushp0021.everythinglocal.delivery.data.DeliveryRepository
import com.ayushp0021.everythinglocal.delivery.theme.DeliveryPartnerTheme
import com.ayushp0021.everythinglocal.delivery.ui.DeliveryApp
import com.ayushp0021.everythinglocal.delivery.viewmodel.DeliveryViewModel

class MainActivity : ComponentActivity() {

    private val environmentConfig by lazy {
        EnvironmentConfig(
            environment = AppEnvironment.fromBuildConfig(BuildConfig.ENVIRONMENT),
            apiBaseUrl = BuildConfig.API_BASE_URL,
            imageBaseUrl = BuildConfig.IMAGE_BASE_URL,
            enableHttpLogging = BuildConfig.ENABLE_HTTP_LOGS,
            allowDebugUrlOverride = BuildConfig.ALLOW_DEBUG_URL_OVERRIDE
        )
    }

    private val viewModel: DeliveryViewModel by viewModels {
        object : ViewModelProvider.Factory {
            override fun <T : ViewModel> create(modelClass: Class<T>): T {
                val sessionManager = SessionManager(applicationContext)
                val repository = DeliveryRepository(
                    context = applicationContext,
                    sessionManager = sessionManager,
                    environmentConfig = environmentConfig
                )
                @Suppress("UNCHECKED_CAST")
                return DeliveryViewModel(repository) as T
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        ImageUrlResolver.configure(environmentConfig.normalizedImageBaseUrl)
        setContent {
            DeliveryPartnerTheme {
                DeliveryApp(viewModel = viewModel)
            }
        }
    }
}
