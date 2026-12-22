import { Button, Form, Input, message } from "antd"
import type React from "react"
import { useContext, useState } from "react"
import intl from "react-intl-universal"
import {
    addFrequentlyVisitedWebsite,
    Constants,
    hashCode,
    NewtabContext,
    resetFrequentlyVisitedWebsiteLayout,
    websiteInspect
} from "~util/common"
import type { FrequentlyVisitedWebsite } from "~util/types"

export const DEFAULT_SEARCH_ENGINE = Constants.DEFAULT_SEARCH_ENGINES[2]

export const AddWebsite: React.FC<{}> = (props) => {
    const {
        frequentlyVisitedWebsiteContainerWidth,
        setFrequentlyVisitedWebsites
    } = useContext(NewtabContext)
    const [loading, setLoading] = useState<boolean>(false)
    const [messageApi, contextHolder] = message.useMessage()
    const [form] = Form.useForm()
    return (
        <>
            {contextHolder}
            <Form
                name="basic"
                form={form}
                labelCol={{ span: 4 }}
                wrapperCol={{ span: 20 }}
                style={{ maxWidth: 600 }}
                initialValues={{ remember: true }}
                onFinish={async (values) => {
                    const { name, url } = values
                    setLoading(true)
                    try {
                        const _website = await websiteInspect(url)
                        const {
                            url: resolvedUrl,
                            title,
                            status,
                            favicon
                        } = _website
                        const website: FrequentlyVisitedWebsite = {
                            id: hashCode(resolvedUrl + Date.now()),
                            name,
                            url: resolvedUrl,
                            favicon,
                            title,
                            ranking: 0,
                            status,
                            createTime: Date.now()
                        }
                        await addFrequentlyVisitedWebsite(website)
                        messageApi.info(
                            intl
                                .get("website-add-success")
                                .d("Website add success!")
                        )
                        const layout =
                            await resetFrequentlyVisitedWebsiteLayout(
                                frequentlyVisitedWebsiteContainerWidth
                            )
                        setFrequentlyVisitedWebsites(layout)
                        form.resetFields()
                    } catch (err) {
                        console.error(err)
                        messageApi.error(
                            intl
                                .get("website-add-quota-exceeded")
                                .d(
                                    "Failed to add website: storage quota exceeded or write error."
                                )
                        )
                    } finally {
                        setLoading(false)
                    }
                }}
                onFinishFailed={() => {}}
                autoComplete="off">
                <Form.Item
                    label={intl.get("website-add-form-name").d("Name")}
                    name="name"
                    rules={[
                        {
                            required: true,
                            message: intl
                                .get("website-add-form-name-required")
                                .d("Please input website name")
                        }
                    ]}>
                    <Input />
                </Form.Item>

                <Form.Item
                    label={intl.get("website-add-form-url").d("Url")}
                    name="url"
                    rules={[
                        {
                            required: true,
                            message: intl
                                .get("website-add-form-url-required")
                                .d("Please input website url")
                        }
                    ]}>
                    <Input />
                </Form.Item>

                <Form.Item wrapperCol={{ offset: 8, span: 16 }}>
                    <Button type="primary" htmlType="submit" loading={loading}>
                        {intl.get("website-add-form-submit").d("Submit")}
                    </Button>
                </Form.Item>
            </Form>
        </>
    )
}
export default AddWebsite
